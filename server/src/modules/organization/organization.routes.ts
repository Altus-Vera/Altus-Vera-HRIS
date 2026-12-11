import { Router } from 'express';
import { resourceRouter } from '../../lib/crud.js';
import { orgUnitController as c } from './organization.controller.js';
import { costCenters, countries, labourActRules, levels, locations } from './organization.resources.js';

export const organizationRoutes = Router()
  .get('/org-units', c.list)
  .get('/org-units/tree', c.tree)
  .post('/org-units', c.create)
  .put('/org-units/:id', c.update)
  .delete('/org-units/:id', c.remove)
  .use('/cost-centers', resourceRouter(costCenters))
  .use('/countries', resourceRouter(countries))
  .use('/locations', resourceRouter(locations))
  .use('/levels', resourceRouter(levels))
  .use('/labour-act-rules', resourceRouter(labourActRules));
