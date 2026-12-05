import type { Request, Response } from 'express';
import { sendXlsx } from '../../lib/excel.js';
import { analyticsService } from './analytics.service.js';
import type { Params } from './reports.js';

/** Query lookup that ignores key case, as model binding did in the previous API. */
const queryParams = (req: Request): Params => {
  const map = new Map<string, string>();
  for (const [k, v] of Object.entries(req.query)) {
    const val = Array.isArray(v) ? v[0] : v;
    if (typeof val === 'string' && !map.has(k.toLowerCase())) map.set(k.toLowerCase(), val);
  }
  return (name) => map.get(name.toLowerCase());
};

const preview = (kind: 'dynamic' | 'coded') => async (req: Request, res: Response) => {
  const p = queryParams(req);
  const out = await analyticsService.report(kind, p('reportName') ?? '', p('action') ?? 'Preview', p);
  if (out.kind === 'xlsx') sendXlsx(res, out.fileName, out.data);
  else res.status(200).type('text/html; charset=utf-8').send(out.body);
};

export const analyticsController = {
  dynamicPreview: preview('dynamic'),
  codedPreview: preview('coded'),
  tree: (_req: Request, res: Response) => void res.json(analyticsService.tree()),
  biReports: (_req: Request, res: Response) => void res.json([]),
  biDashboards: (_req: Request, res: Response) => void res.json([]),
};
