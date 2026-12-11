import Anthropic from '@anthropic-ai/sdk';
import type { Knex } from 'knex';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { live } from '../../db/repository.js';
import { BusinessRuleError, NotFoundError } from '../../lib/errors.js';
import { companyOf } from '../../lib/labourAct.js';
import { logger } from '../../lib/logger.js';

/**
 * HR letters drafted from the employee record. Templates always work; with AI enabled, HR can ask
 * for the draft to be rewritten (tone, extra points, Sinhala or Tamil), and only the draft is sent.
 */
export const LETTER_TYPES = {
  confirmation: 'Confirmation of employment',
  promotion: 'Promotion letter',
  increment: 'Salary increment letter',
  service: 'Service letter (to whom it may concern)',
  salary: 'Salary certificate',
  warning: 'Warning letter',
  relieving: 'Relieving and experience letter',
} as const;
export type LetterType = keyof typeof LETTER_TYPES;

export const letterSchema = z.object({
  type: z.enum(Object.keys(LETTER_TYPES) as [LetterType, ...LetterType[]]),
  staffNo: z.coerce.number().int().positive(),
  /** Free-text details, e.g. the new designation, the reason for a warning or the purpose of a service letter. */
  details: z.string().trim().max(2000).default(''),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  newSalary: z.number().positive().optional(),
  /** Ask the AI to rewrite the draft: tone, language or extra instructions. */
  aiInstructions: z.string().trim().max(1000).optional(),
});

const fmt = (d: Date | string | null | undefined) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '—');
const money = (n: number) => `Rs. ${n.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export async function draftLetter(db: Knex, i: z.infer<typeof letterSchema>, by: string): Promise<{ title: string; text: string; ai: boolean }> {
  const e = await live(db, 'Employees', 'e').leftJoin('Designations as d', 'd.Id', 'e.DesignationId').where('e.StaffNo', i.staffNo)
    .first('e.Id', 'e.FullName', 'e.CallingTitle', 'e.NameWithInitials', 'e.OrgUnitId', 'e.JoinedDate', 'e.ResignedDate', 'e.BasicSalary',
      'e.ProbationConfirmedDate', 'e.EPFNo', 'd.Title as Designation');
  if (!e) throw new NotFoundError('Employee', i.staffNo);
  const units = new Map(((await live(db, 'OrgUnits').select('Id', 'Name', 'Address', 'ParentOrgUnitId', 'IsCompany', 'LabourAct', 'LabourActRuleId')) as Array<{
    Id: number; Name: string; Address: string | null; ParentOrgUnitId: number | null; IsCompany: boolean; LabourAct: number; LabourActRuleId: number | null;
  }>).map((u) => [u.Id, u]));
  const c = companyOf(e.OrgUnitId, units);
  const company = c ? units.get(c.Id)! : null;
  const companyName = company?.Name ?? 'the Company';
  const name = `${e.CallingTitle ? `${e.CallingTitle}. ` : ''}${e.NameWithInitials || e.FullName}`;
  const effective = fmt(i.effectiveDate ?? new Date());
  const today = fmt(new Date());
  const salary = Number(e.BasicSalary ?? 0);
  const details = i.details ? `${i.details}\n\n` : '';

  const head = `${companyName}\n${company?.Address ?? ''}\n\n${today}\n\n`;
  const to = `${name}\nStaff No: ${i.staffNo}\n\n`;
  const sign = `\n\nYours faithfully,\n\n\n______________________\nHuman Resources\n${companyName}`;
  const bodies: Record<LetterType, string> = {
    confirmation: `${to}Dear ${name},\n\nConfirmation of Employment\n\nWe are pleased to inform you that, having completed your probationary period satisfactorily, your employment as ${e.Designation ?? 'a member of staff'} is confirmed with effect from ${effective}.\n\n${details}All other terms and conditions of your employment remain unchanged. We thank you for your contribution and wish you continued success.`,
    promotion: `${to}Dear ${name},\n\nPromotion\n\nWe are pleased to inform you that you have been promoted with effect from ${effective}.\n\n${details}${i.newSalary ? `Your revised basic salary will be ${money(i.newSalary)} per month. ` : ''}EPF and ETF contributions will continue to be made on your revised earnings. All other terms and conditions remain unchanged.\n\nCongratulations on your promotion.`,
    increment: `${to}Dear ${name},\n\nSalary Increment\n\nWe are pleased to inform you that your basic salary has been revised from ${money(salary)} to ${money(i.newSalary ?? salary)} per month with effect from ${effective}.\n\n${details}This revision reflects your performance and contribution. All other terms and conditions remain unchanged.`,
    service: `TO WHOM IT MAY CONCERN\n\nThis is to certify that ${name} (Staff No ${i.staffNo}${e.EPFNo ? `, EPF No ${e.EPFNo}` : ''}) has been employed at ${companyName} since ${fmt(e.JoinedDate)}${e.ResignedDate ? ` until ${fmt(e.ResignedDate)}` : ''} and ${e.ResignedDate ? 'served' : 'currently serves'} as ${e.Designation ?? 'a member of staff'}.\n\n${details}This letter is issued at the request of the employee and carries no liability on the part of the Company.`,
    salary: `TO WHOM IT MAY CONCERN\n\nSalary Certificate\n\nThis is to certify that ${name} (Staff No ${i.staffNo}) is employed at ${companyName} as ${e.Designation ?? 'a member of staff'} since ${fmt(e.JoinedDate)}, and draws a monthly basic salary of ${money(salary)}.\n\n${details}This certificate is issued at the request of the employee for the purpose stated and carries no liability on the part of the Company.`,
    warning: `${to}Dear ${name},\n\nLetter of Warning\n\n${details || 'This letter concerns conduct that does not meet the standards expected of employees of the Company.\n\n'}You are hereby warned that any repetition may result in further disciplinary action in accordance with the Company's disciplinary procedure. You may submit a written explanation within seven (7) days of receiving this letter.\n\nPlease acknowledge receipt by signing the attached copy.`,
    relieving: `TO WHOM IT MAY CONCERN\n\nRelieving and Experience Letter\n\nThis is to certify that ${name} (Staff No ${i.staffNo}) was employed at ${companyName} from ${fmt(e.JoinedDate)} to ${fmt(e.ResignedDate ?? i.effectiveDate ?? new Date())} and last held the position of ${e.Designation ?? 'a member of staff'}.\n\n${details}${name} has been relieved of all duties and we wish them success in their future endeavours.`,
  };
  const isCert = ['service', 'salary', 'relieving'].includes(i.type);
  const draft = head + bodies[i.type] + (isCert ? sign.replace('Yours faithfully,\n\n\n', '\n') : sign);

  if (!i.aiInstructions) return { title: LETTER_TYPES[i.type], text: draft, ai: false };
  if (!env.AI_ENABLED) throw new BusinessRuleError('AI features are not enabled for this installation.');
  try {
    const client = new Anthropic();
    const res = await client.beta.messages.create({
      model: env.AI_MODEL,
      max_tokens: 16000,
      system: 'You edit formal HR letters for Sri Lankan companies. Keep every fact, name, number and date in the draft exactly as given; do not invent facts. Follow the instructions on tone, language (English, Sinhala or Tamil) and extra points. Return only the letter text.',
      messages: [{ role: 'user', content: `Instructions: ${i.aiInstructions}\n\nDraft letter:\n\n${draft}` }],
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    if (res.stop_reason === 'refusal') throw new BusinessRuleError('The AI declined to rewrite this letter.');
    const text = res.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('\n').trim();
    logger.info({ by, type: i.type }, 'AI letter drafted');
    return { title: LETTER_TYPES[i.type], text: text || draft, ai: true };
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      logger.error({ status: err.status }, 'AI letter failed');
      throw new BusinessRuleError('The AI service could not rewrite the letter right now. The standard draft is still available.');
    }
    throw err;
  }
}
