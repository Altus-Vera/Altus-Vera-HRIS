import type { Request, Response } from 'express';
import multer from 'multer';
import { sendXlsx } from '../../lib/excel.js';
import { actor } from '../../middleware/auth.js';
import { dataCenterService as service } from './dataCenter.service.js';

/** Imports are parsed in memory; the largest accepted file is 20 MB. */
export const importUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024, files: 1 } }).single('file');

const firstString = (v: unknown): string | undefined => (Array.isArray(v) ? firstString(v[0]) : typeof v === 'string' ? v : undefined);

export const dataCenterController = {
  async import(req: Request, res: Response) {
    res.json(await service.import(String(req.params.entity), req.file, actor(req)));
  },

  async export(req: Request, res: Response) {
    const query = new Map(Object.entries(req.query).map(([k, v]) => [k.toLowerCase(), firstString(v)]));
    const out = await service.export(String(req.params.entity), (name) => query.get(name.toLowerCase()));
    sendXlsx(res, out.fileName, out.data);
  },

  async template(req: Request, res: Response) {
    const out = await service.template(String(req.params.entity));
    if (!out) {
      res.status(404).end();
      return;
    }
    sendXlsx(res, out.fileName, out.data);
  },
};
