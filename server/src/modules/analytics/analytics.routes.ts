import { Router } from 'express';
import { analyticsController as c } from './analytics.controller.js';

export const analyticsRoutes = Router()
  .get('/dynamic-reports/preview', c.dynamicPreview)
  .get('/coded-reports/preview', c.codedPreview)
  .get('/reports/tree', c.tree)
  .get('/bi-reports', c.biReports)
  .get('/bi-dashboards', c.biDashboards);
