import { Router } from 'express';
import { resourceRouter } from '../../lib/crud.js';
import { intParam } from '../../lib/http.js';
import { actor, requireRoles } from '../../middleware/auth.js';
import * as r from './expenses.resources.js';
import { expenseClaimWorkflow as wf } from './expenses.service.js';

const approvers = requireRoles('Admin', 'HR', 'Manager');

export const expensesRoutes = Router()
  .use('/types', resourceRouter(r.types))
  .use('/categories', resourceRouter(r.categories))
  .use('/items', resourceRouter(r.items))
  .post('/claims/:id/submit', async (req, res) => {
    await wf.submit(intParam(req), actor(req));
    res.status(204).end();
  })
  .post('/claims/:id/approve', approvers, async (req, res) => {
    await wf.approve(intParam(req), actor(req));
    res.status(204).end();
  })
  .post('/claims/:id/reject', approvers, async (req, res) => {
    await wf.reject(intParam(req), req.body, actor(req));
    res.status(204).end();
  })
  .use('/claims', resourceRouter(r.claims));
