import { filterInScope } from '../../lib/access.js';
import { Router } from 'express';
import { actor } from '../../middleware/auth.js';
import { db } from '../../db/knex.js';
import { aiEnabled, askAssistant } from './assistant.js';
import { attritionRisk } from './attritionRisk.js';
import { draftLetter, LETTER_TYPES, letterSchema } from './letters.js';
import { parse } from '../../lib/http.js';

export const aiRoutes = Router()
  .get('/status', (_req, res) => { res.json({ enabled: aiEnabled() }); })
  // Rules-based, so it works without AI_ENABLED.
  .get('/attrition-risk', async (req, res) => {
    const c = Number(req.query.companyId);
    res.json(await filterInScope(await attritionRisk(db, Number.isInteger(c) && c > 0 ? c : undefined), (r) => r.employeeId));
  })
  .get('/letter-types', (_req, res) => { res.json(Object.entries(LETTER_TYPES).map(([key, label]) => ({ key, label }))); })
  .post('/letters', async (req, res) => { res.json(await draftLetter(db, parse(letterSchema, req.body), actor(req))); })
  .post('/assistant', async (req, res) => { res.json(await askAssistant(req.body, actor(req))); });
