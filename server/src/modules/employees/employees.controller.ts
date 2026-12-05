import type { Request, Response } from 'express';
import { BadRequestMessage } from '../../lib/errors.js';
import { boolQuery, intParam, intQuery, strQuery } from '../../lib/http.js';
import { actor } from '../../middleware/auth.js';
import { employeeService as svc } from './employees.service.js';

const kindOf = (req: Request) => String(req.params.kind);

export const employeesController = {
  async list(req: Request, res: Response) {
    res.json(
      await svc.list({
        search: strQuery(req, 'search'),
        departmentId: intQuery(req, 'departmentId'),
        subDepartmentId: intQuery(req, 'subDepartmentId'),
        orgUnitId: intQuery(req, 'orgUnitId'),
        designationId: intQuery(req, 'designationId'),
        isActive: boolQuery(req, 'isActive'),
      }),
    );
  },
  async get(req: Request, res: Response) {
    res.json(await svc.get(intParam(req)));
  },
  async create(req: Request, res: Response) {
    const id = await svc.create(req.body, actor(req));
    res.status(201).location(`/api/v1/employees/${id}`).json(id);
  },
  async update(req: Request, res: Response) {
    await svc.update(intParam(req), req.body, actor(req));
    res.status(204).end();
  },
  async remove(req: Request, res: Response) {
    await svc.remove(intParam(req), actor(req));
    res.status(204).end();
  },

  async listChildren(req: Request, res: Response) {
    res.json(await svc.listChildren(kindOf(req), intParam(req)));
  },
  async addChild(req: Request, res: Response) {
    const id = intParam(req);
    const subId = await svc.addChild(kindOf(req), id, req.body, actor(req));
    res.status(201).location(`/employees/${id}/${kindOf(req)}/${subId}`).json(subId);
  },
  async updateChild(req: Request, res: Response) {
    await svc.updateChild(kindOf(req), intParam(req), intParam(req, 'subId'), req.body, actor(req));
    res.status(204).end();
  },
  async removeChild(req: Request, res: Response) {
    await svc.removeChild(kindOf(req), intParam(req), intParam(req, 'subId'), actor(req));
    res.status(204).end();
  },

  async uploadAttachment(req: Request, res: Response) {
    const id = intParam(req);
    if (!req.file || req.file.size === 0) throw new BadRequestMessage('No file provided.');
    const description = typeof req.body?.description === 'string' ? req.body.description.slice(0, 500) : undefined;
    const subId = await svc.addAttachment(id, req.file, description, actor(req));
    res.status(201).location(`/employees/${id}/attachments/${subId}`).json(subId);
  },
  async removeAttachment(req: Request, res: Response) {
    await svc.removeAttachment(intParam(req), intParam(req, 'subId'), actor(req));
    res.status(204).end();
  },

  async listDesignations(_req: Request, res: Response) {
    res.json(await svc.listDesignations());
  },
  async createDesignation(req: Request, res: Response) {
    const id = await svc.createDesignation(req.body, actor(req));
    res.status(201).location(`designations/${id}`).json(id);
  },
  async updateDesignation(req: Request, res: Response) {
    await svc.updateDesignation(intParam(req), req.body, actor(req));
    res.status(204).end();
  },
  async removeDesignation(req: Request, res: Response) {
    await svc.removeDesignation(intParam(req), actor(req));
    res.status(204).end();
  },
};
