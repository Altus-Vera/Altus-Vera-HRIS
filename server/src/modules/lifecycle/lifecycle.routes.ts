import { Router } from 'express';
import { lifecycleService as svc } from './lifecycle.service.js';
import { lifecycleController as c } from './lifecycle.controller.js';

export const lifecycleRoutes = Router()
  .get('/reasons', c.listReasons)
  .post('/reasons', c.createReason)
  .put('/reasons/:id', c.updateReason)
  .delete('/reasons/:id', c.removeReason)

  .get('/application-types', c.listTypes)
  .get('/application-types/:id', c.getType)
  .post('/application-types', c.createType)
  .put('/application-types/:id', c.updateType)
  .delete('/application-types/:id', c.removeType)
  .post('/application-types/:typeId/fields', c.addTypeField)
  .put('/application-types/:typeId/fields/:id', c.updateTypeField)
  .delete('/application-types/:typeId/fields/:id', c.removeTypeField)
  .post('/application-types/:typeId/reasons', c.addTypeReason)
  .delete('/application-types/:typeId/reasons/:id', c.removeTypeReason)

  .get('/applications', c.listApplications)
  .get('/change-fields', (_req, res) => { res.json(svc.changeFields()); })
  .get('/applications/:id', c.getApplication)
  .post('/applications', c.createApplication)
  .put('/applications/:id', c.updateApplication)
  .delete('/applications/:id', c.removeApplication)
  .post('/applications/:id/approve', c.approve)
  .post('/applications/:id/reject', c.reject)
  .post('/applications/:applicationId/changes', c.addChange)
  .put('/applications/:applicationId/changes/:id', c.updateChange)
  .delete('/applications/:applicationId/changes/:id', c.removeChange);
