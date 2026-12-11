import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { db } from '../../db/knex.js';
import { env } from '../../config/env.js';
import { BusinessRuleError } from '../../lib/errors.js';
import { parse } from '../../lib/http.js';
import { logger } from '../../lib/logger.js';
import { HR_TOOLS, runHrTool } from './hrTools.js';

/**
 * AI HR assistant (premium). Answers HR staff in English, Sinhala or Tamil, looking facts up only
 * through the read-only tools in hrTools.ts. Off unless AI_ENABLED=true and Anthropic credentials are set.
 */
const SYSTEM = `You are the HR assistant inside Altus Vera HRIS, used by HR staff of Sri Lankan companies.
Answer in the language the user writes in (English, Sinhala or Tamil).
Look facts up with the tools; never guess employee data, and say so when a tool returns nothing.
Apply Sri Lankan employment rules where relevant: Shop and Office Employees Act and Wages Boards, EPF 8%/12%, ETF 3%, APIT, the Payment of Gratuity Act (5 years' service, half a month's salary per year), and the national minimum wage.
Keep answers short and practical. Use a small table or list when listing employees.
You can only read data. If asked to change something, explain where in the system HR can do it.`;

const MAX_TOOL_ROUNDS = 6;

export const askSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(8000) })).max(20).default([]),
});

let client: Anthropic | null = null;
export const aiEnabled = () => env.AI_ENABLED;

export async function askAssistant(body: unknown, user: string): Promise<{ answer: string; toolsUsed: string[] }> {
  if (!env.AI_ENABLED) throw new BusinessRuleError('AI features are not enabled for this installation.');
  const i = parse(askSchema, body);
  client ??= new Anthropic();
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...i.history.map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: i.question },
  ];
  const toolsUsed: string[] = [];

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    let response: Anthropic.Beta.BetaMessage;
    try {
      response = await client.beta.messages.create({
        model: env.AI_MODEL,
        max_tokens: 16000,
        system: SYSTEM,
        tools: HR_TOOLS,
        messages,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      });
    } catch (err) {
      if (err instanceof Anthropic.AuthenticationError) throw new BusinessRuleError('The AI service rejected the configured credentials.');
      if (err instanceof Anthropic.RateLimitError) throw new BusinessRuleError('The AI service is busy. Try again in a minute.');
      if (err instanceof Anthropic.APIError) {
        logger.error({ status: err.status }, 'AI request failed');
        throw new BusinessRuleError('The AI service could not answer right now.');
      }
      throw err;
    }
    if (response.stop_reason === 'refusal') return { answer: 'The assistant cannot help with that request.', toolsUsed };
    // Keep the full content (thinking and tool-use blocks included) in the history.
    messages.push({ role: 'assistant', content: response.content });
    if (response.stop_reason !== 'tool_use') {
      const answer = response.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('\n').trim();
      logger.info({ user, tools: toolsUsed }, 'AI assistant answered');
      return { answer: answer || 'No answer was produced.', toolsUsed };
    }
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== 'tool_use') continue;
      toolsUsed.push(block.name);
      try {
        const out = await runHrTool(db, block.name, (block.input ?? {}) as Record<string, unknown>);
        results.push({ type: 'tool_result', tool_use_id: block.id, content: JSON.stringify(out) });
      } catch (err) {
        logger.error({ err, tool: block.name }, 'AI tool failed');
        results.push({ type: 'tool_result', tool_use_id: block.id, content: 'The lookup failed.', is_error: true });
      }
    }
    messages.push({ role: 'user', content: results });
  }
  return { answer: 'The question needed too many lookups. Try asking something more specific.', toolsUsed };
}
