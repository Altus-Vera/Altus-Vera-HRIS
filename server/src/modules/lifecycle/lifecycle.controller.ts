import type { Request, Response } from 'express';
import { intParam, strQuery } from '../../lib/http.js';
import { actor as by } from '../../middleware/auth.js';
import { lifecycleService as svc } from './lifecycle.service.js';

const noContent = (res: Response) => res.status(204).end();
const orNotFound = (res: Response, value: unknown) => (value ? res.json(value) : res.status(404).end());

export const lifecycleController = {
  listReasons: async (_req: Request, res: Response) => { res.json(await svc.listReasons()); },
  createReason: async (req: Request, res: Response) => { res.json(await svc.createReason(req.body, by(req))); },
  updateReason: async (req: Request, res: Response) => { await svc.updateReason(intParam(req), req.body, by(req)); noContent(res); },
  removeReason: async (req: Request, res: Response) => { await svc.removeReason(intParam(req), by(req)); noContent(res); },

  listTypes: async (_req: Request, res: Response) => { res.json(await svc.listTypes()); },
  getType: async (req: Request, res: Response) => { orNotFound(res, await svc.getType(intParam(req))); },
  createType: async (req: Request, res: Response) => { res.json(await svc.createType(req.body, by(req))); },
  updateType: async (req: Request, res: Response) => { await svc.updateType(intParam(req), req.body, by(req)); noContent(res); },
  removeType: async (req: Request, res: Response) => { await svc.removeType(intParam(req), by(req)); noContent(res); },

  addTypeField: async (req: Request, res: Response) => { res.json(await svc.addTypeField(intParam(req, 'typeId'), req.body, by(req))); },
  updateTypeField: async (req: Request, res: Response) => { await svc.updateTypeField(intParam(req), req.body, by(req)); noContent(res); },
  removeTypeField: async (req: Request, res: Response) => { await svc.removeTypeField(intParam(req), by(req)); noContent(res); },
  addTypeReason: async (req: Request, res: Response) => { res.json(await svc.addTypeReason(intParam(req, 'typeId'), req.body, by(req))); },
  removeTypeReason: async (req: Request, res: Response) => { await svc.removeTypeReason(intParam(req), by(req)); noContent(res); },

  listApplications: async (req: Request, res: Response) => { res.json(await svc.listApplications(strQuery(req, 'status'))); },
  getApplication: async (req: Request, res: Response) => { orNotFound(res, await svc.getApplication(intParam(req))); },
  createApplication: async (req: Request, res: Response) => { res.json(await svc.createApplication(req.body, by(req))); },
  updateApplication: async (req: Request, res: Response) => { await svc.updateApplication(intParam(req), req.body, by(req)); noContent(res); },
  removeApplication: async (req: Request, res: Response) => { await svc.removeApplication(intParam(req), by(req)); noContent(res); },
  approve: async (req: Request, res: Response) => { await svc.approveApplication(intParam(req), req.body, by(req)); noContent(res); },
  reject: async (req: Request, res: Response) => { await svc.rejectApplication(intParam(req), req.body, by(req)); noContent(res); },

  addChange: async (req: Request, res: Response) => { res.json(await svc.addChange(intParam(req, 'applicationId'), req.body, by(req))); },
  updateChange: async (req: Request, res: Response) => { await svc.updateChange(intParam(req), req.body, by(req)); noContent(res); },
  removeChange: async (req: Request, res: Response) => { await svc.removeChange(intParam(req), by(req)); noContent(res); },
};
