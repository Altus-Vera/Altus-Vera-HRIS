import type { Request, Response } from 'express';
import { intParam } from '../../lib/http.js';
import { actor } from '../../middleware/auth.js';
import { orgUnitService } from './organization.service.js';

export const orgUnitController = {
  async list(_req: Request, res: Response) {
    res.json(await orgUnitService.list());
  },
  async tree(_req: Request, res: Response) {
    res.json(await orgUnitService.tree());
  },
  async create(req: Request, res: Response) {
    res.json(await orgUnitService.create(req.body, actor(req)));
  },
  async update(req: Request, res: Response) {
    await orgUnitService.update(intParam(req), req.body, actor(req));
    res.status(204).end();
  },
  async remove(req: Request, res: Response) {
    await orgUnitService.remove(intParam(req), actor(req));
    res.status(204).end();
  },
};
