import { Router } from 'express';
import { dashboardService } from './dashboard.service.js';

export const dashboardRoutes = Router().get('/summary', async (_req, res) => {
  res.json(await dashboardService.summary());
});
