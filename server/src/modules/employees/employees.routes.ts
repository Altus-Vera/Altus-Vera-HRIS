import { Router } from 'express';
import { employeesController as c } from './employees.controller.js';
import { attachmentUpload } from './employees.upload.js';


export const employeesRoutes = Router()
  // Designations (registered before /:id so the literal segment wins).
  .get('/designations', c.listDesignations)
  .post('/designations', c.createDesignation)
  .put('/designations/:id', c.updateDesignation)
  .delete('/designations/:id', c.removeDesignation)

  .get('/', c.list)
  .post('/', c.create)
  .get('/:id', c.get)
  .put('/:id', c.update)
  .delete('/:id', c.remove)

  // Attachments: multipart upload and file clean-up on delete.
  .post('/:id/attachments', attachmentUpload.single('file'), c.uploadAttachment)
  .delete('/:id/attachments/:subId', c.removeAttachment)

  // Other sub-records share one set of handlers.
  .get('/:id/:kind', c.listChildren)
  .post('/:id/:kind', c.addChild)
  .put('/:id/:kind/:subId', c.updateChild)
  .delete('/:id/:kind/:subId', c.removeChild);
