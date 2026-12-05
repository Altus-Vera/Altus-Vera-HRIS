import { Router } from 'express';
import { resourceRouter } from '../../lib/crud.js';
import * as r from './training.resources.js';

export const trainingRoutes = Router()
  .use('/types', resourceRouter(r.types))
  .use('/venues', resourceRouter(r.venues))
  .use('/needs', resourceRouter(r.needs))
  .use('/institutes', resourceRouter(r.institutes))
  .use('/subjects', resourceRouter(r.subjects))
  .use('/course-types', resourceRouter(r.courseTypes))
  .use('/resource-persons', resourceRouter(r.resourcePersons))
  .use('/courses', resourceRouter(r.courses))
  .use('/programs', resourceRouter(r.programs))
  .use('/need-applications', resourceRouter(r.needApplications));
