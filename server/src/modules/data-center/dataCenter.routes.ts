import { Router } from 'express';
import { dataCenterController as c, importUpload } from './dataCenter.controller.js';

export const dataCenterRoutes = Router()
  .post('/import/:entity', importUpload, c.import)
  .get('/export/:entity', c.export)
  .get('/template/:entity', c.template);
