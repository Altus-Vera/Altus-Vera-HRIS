import { Router } from 'express';
import { accessSummary, authorize, currentAccess } from './lib/access.js';
import { authenticate } from './middleware/auth.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { aiRoutes } from './modules/ai/ai.routes.js';
import { analyticsRoutes } from './modules/analytics/analytics.routes.js';
import { attendanceRoutes } from './modules/attendance/attendance.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { dataCenterRoutes } from './modules/data-center/dataCenter.routes.js';
import { employeesRoutes } from './modules/employees/employees.routes.js';
import { expensesRoutes } from './modules/expenses/expenses.routes.js';
import { lifecycleRoutes } from './modules/lifecycle/lifecycle.routes.js';
import { lookupsRoutes } from './modules/lookups/lookups.routes.js';
import { organizationRoutes } from './modules/organization/organization.routes.js';
import { payrollRoutes } from './modules/payroll/payroll.routes.js';
import { performanceRoutes } from './modules/performance/performance.routes.js';
import { trainingRoutes } from './modules/training/training.routes.js';
import { selfServiceRoutes } from './modules/self-service/selfService.routes.js';


/**
 * Routes under /api/v1. Everything except sign-in requires a valid bearer token, then the caller's
 * role matrix (lib/access.ts): the module right for the request, their data scope and field groups.
 */
export const apiRouter = Router()
  .use('/auth', authRoutes)
  .use(authenticate)
  .use(authorize)
  .get('/access', (_req, res) => { res.json(accessSummary(currentAccess()!)); })
  .use('/me', selfServiceRoutes)
  .use('/employees', employeesRoutes)
  .use('/lookups', lookupsRoutes)
  .use('/organization', organizationRoutes)
  .use('/attendance', attendanceRoutes)
  .use('/lifecycle', lifecycleRoutes)
  .use('/dashboard', dashboardRoutes)
  .use('/analytics', analyticsRoutes)
  .use('/data-center', dataCenterRoutes)
  .use('/payroll', payrollRoutes)
  .use('/performance', performanceRoutes)
  .use('/training', trainingRoutes)
  .use('/expenses', expensesRoutes)
  .use('/ai', aiRoutes)
  .use('/admin', adminRoutes);
