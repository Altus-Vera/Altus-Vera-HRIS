import { z } from 'zod';
import { zDate, zId, zName, zOptDate, zOptId, zOptStr } from '../../lib/http.js';

const optTime = z.string().regex(/^\d{2}:\d{2}$/, 'must be a valid time (HH:mm).').nullish();

export const nameSchema = z.object({ name: zName() });
export const instituteSchema = z.object({ name: zName(), countryId: zOptId });

export const courseSchema = z.object({
  name: zName(),
  description: zOptStr(2000),
  typeId: zOptId,
  dressCode: zOptStr(200),
  resourcePersonId: zOptId,
  trainingNeedId: zOptId,
  expenseItems: z.array(z.object({ expense: zName(), amount: z.coerce.number().min(0).default(0), perHead: z.boolean().default(false) })).default([]),
});

export const programSchema = z.object({
  name: zName(),
  courseId: zOptId,
  registrationCutOffDate: zOptDate,
  startDate: zOptDate,
  endDate: zOptDate,
  participantEmployeeIds: z.array(zId).default([]),
  sessions: z.array(z.object({ date: zDate, venue: zOptStr(200), startTime: optTime, endTime: optTime })).default([]),
});

export const needApplicationSchema = z.object({
  employeeId: zId,
  trainingNeedId: zOptId,
  objective: zOptStr(2000),
  approvedByName: zOptStr(200),
  approvedDate: zOptDate,
});
