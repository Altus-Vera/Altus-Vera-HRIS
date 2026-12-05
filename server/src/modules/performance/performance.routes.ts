import { Router } from 'express';
import { resourceRouter } from '../../lib/crud.js';
import * as r from './performance.resources.js';

export const performanceRoutes = Router()
  .use('/scales', resourceRouter(r.scales))
  .use('/competency-groups', resourceRouter(r.competencyGroups))
  .use('/competency-areas', resourceRouter(r.competencyAreas))
  .use('/competencies', resourceRouter(r.competencies))
  .use('/proficiency-profiles', resourceRouter(r.proficiencyProfiles))
  .use('/evaluations', resourceRouter(r.evaluations))
  .use('/goal-groups', resourceRouter(r.goalGroups))
  .use('/goal-proposals', resourceRouter(r.goalProposals))
  .use('/assessment-sheets', resourceRouter(r.assessmentSheets));
