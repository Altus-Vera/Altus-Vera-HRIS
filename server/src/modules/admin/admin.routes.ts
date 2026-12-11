import { Router } from 'express';
import { resourceRouter } from '../../lib/crud.js';
import { intParam, strQuery } from '../../lib/http.js';
import { actor, requireRoles } from '../../middleware/auth.js';
import * as r from './admin.resources.js';
import { adminService as svc } from './admin.service.js';

/** Administration is restricted to the Admin role. */
export const adminRoutes = Router()
  .use(requireRoles('Admin'))
  .get('/users', async (_req, res) => {
    res.json(await svc.listUsers());
  })
  .post('/users', async (req, res) => {
    res.json(await svc.createUser(req.body, actor(req)));
  })
  .put('/users/:id', async (req, res) => {
    await svc.updateUser(intParam(req), req.body, actor(req));
    res.status(204).end();
  })
  .delete('/users/:id', async (req, res) => {
    await svc.deleteUser(intParam(req), actor(req));
    res.status(204).end();
  })
  .get('/user-roles', async (_req, res) => {
    res.json(await svc.listRoles());
  })
  .post('/user-roles', async (req, res) => {
    res.json(await svc.saveRole(undefined, req.body, actor(req)));
  })
  .put('/user-roles/:id', async (req, res) => {
    await svc.saveRole(intParam(req), req.body, actor(req));
    res.status(204).end();
  })
  .delete('/user-roles/:id', async (req, res) => {
    await svc.deleteRole(intParam(req), actor(req));
    res.status(204).end();
  })
  .use('/login-time-policies', resourceRouter(r.loginTimePolicies))
  .use('/evaluation-scripts', resourceRouter(r.evaluationScripts))
  .get('/failed-time-logs', async (req, res) => {
    res.json(await svc.failedTimeLogs(strQuery(req, 'startDate'), strQuery(req, 'endDate')));
  })
  .post('/failed-time-logs/reprocess', async (req, res) => {
    res.json(await svc.reprocessFailedTimeLogs(req.body, actor(req)));
  });
