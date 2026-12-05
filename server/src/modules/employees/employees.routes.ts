import { Router } from 'express';
import { requireRoles } from '../../middleware/auth.js';
import { employeesController as c } from './employees.controller.js';
import { attachmentUpload } from './employees.upload.js';

const hr = requireRoles('Admin', 'HR');

export const employeesRoutes = Router()
  // Designations (registered before /:id so the literal segment wins).
  .get('/designations', c.listDesignations)
  .post('/designations', hr, c.createDesignation)
  .put('/designations/:id', hr, c.updateDesignation)
  .delete('/designations/:id', hr, c.removeDesignation)

  .get('/', c.list)
  .post('/', hr, c.create)
  .get('/:id', c.get)
  .put('/:id', hr, c.update)
  .delete('/:id', hr, c.remove)

  // Attachments: multipart upload and file clean-up on delete.
  .post('/:id/attachments', hr, attachmentUpload.single('file'), c.uploadAttachment)
  .delete('/:id/attachments/:subId', hr, c.removeAttachment)

  // Other sub-records share one set of handlers.
  .get('/:id/:kind', c.listChildren)
  .post('/:id/:kind', hr, c.addChild)
  .put('/:id/:kind/:subId', hr, c.updateChild)
  .delete('/:id/:kind/:subId', hr, c.removeChild);
