import { Router } from 'express';
import { resourceRouter } from '../../lib/crud.js';
import { lookupResources } from './lookups.resources.js';

export const lookupsRoutes = Router();
for (const [path, def] of Object.entries(lookupResources)) {
  lookupsRoutes.use(`/${path}`, resourceRouter(def));
}
