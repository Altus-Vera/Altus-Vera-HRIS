import { z } from 'zod';
import { zDate, zId, zName } from '../../lib/http.js';

const text = (max = 1000) => z.string().max(max).nullish().transform((v) => v ?? '');
const optId = z.union([z.number().int(), z.string()]).nullish()
  .transform((v) => (v === null || v === undefined || v === '' ? null : Number(v)))
  .refine((v) => v === null || (Number.isInteger(v) && v > 0), 'must be a valid id.');

export const nameSchema = z.object({ name: zName() });
export const describedSchema = z.object({ name: zName(), description: text() });

export const scaleSchema = z.object({
  name: zName(),
  values: z.array(z.object({ value: z.coerce.number(), label: z.string().max(200).default('') })).default([]),
});

export const competencyAreaSchema = z.object({ name: zName(), description: text(), competencyGroupId: zId });

export const competencySchema = z.object({
  name: zName(),
  description: text(),
  competencyAreaId: zId,
  performanceScaleId: zId,
  scaleValues: z.array(z.object({
    value: z.coerce.number(), label: z.string().max(200).default(''), description: text(),
  })).default([]),
});

/** The profile form sends the designation id in `designationName`; `designationId` is accepted too. */
export const proficiencyProfileSchema = z.object({
  name: zName(),
  designationId: optId,
  designationName: optId,
  description: text(),
  competencies: z.array(z.object({
    competencyId: zId, competencyScaleName: text(200), competencyScaleValue: text(200),
  })).default([]),
});

export const evaluationSchema = z.object({
  name: zName(),
  description: text(),
  year: z.number().int().min(1900).max(9999),
  startDate: zDate,
  endDate: zDate,
  evaluationMethod: z.string().max(50).default(''),
  selfWeightage: z.number().min(0).max(100).default(0),
  supervisorWeightage: z.number().min(0).max(100).default(0),
  peerWeightage: z.number().min(0).max(100).default(0),
  subordinateWeightage: z.number().min(0).max(100).default(0),
  employees: z.array(z.object({ employeeId: zId })).default([]),
  stages: z.array(z.object({
    name: zName(), startDate: zDate, endDate: zDate, order: z.coerce.number().int().default(0),
  })).default([]),
}).refine((v) => v.endDate >= v.startDate, { message: 'must be on or after the start date.', path: ['endDate'] });

export const goalProposalSchema = z.object({
  performanceEvaluationId: zId,
  employeeId: zId,
  from: zDate,
  to: zDate,
  items: z.array(z.object({ goalGroupId: zId, description: text(), weight: z.coerce.number().min(0).default(0) })).default([]),
});

export const assessmentSheetSchema = z.object({
  performanceEvaluationId: zId,
  performanceEvaluationStageId: optId,
  employeeId: zId,
});
