import type { z } from 'zod';
import { leftJoinLive, type Row } from '../../db/repository.js';
import { kids, type ResourceDef } from '../../lib/crud.js';
import { fmtDate, parseDateOnly } from '../../lib/format.js';
import { nameOnly, withEmployee } from '../../lib/joins.js';
import * as s from './training.schemas.js';

const d = (v: string | null | undefined) => (v ? parseDateOnly(v) : null);
type NameIn = z.infer<typeof s.nameSchema>;

export const types: ResourceDef<NameIn> = nameOnly('TrainingType', 'TrainingTypes', s.nameSchema);
export const venues: ResourceDef<NameIn> = nameOnly('TrainingVenue', 'TrainingVenues', s.nameSchema);
export const needs: ResourceDef<NameIn> = nameOnly('TrainingNeed', 'TrainingNeeds', s.nameSchema);
export const subjects: ResourceDef<NameIn> = nameOnly('TrainingSubject', 'TrainingSubjects', s.nameSchema);
export const courseTypes: ResourceDef<NameIn> = nameOnly('TrainingCourseType', 'TrainingCourseTypes', s.nameSchema);
export const resourcePersons: ResourceDef<NameIn> = nameOnly('TrainingResourcePerson', 'TrainingResourcePersons', s.nameSchema);

export const institutes: ResourceDef<z.infer<typeof s.instituteSchema>> = {
  entity: 'TrainingInstitute',
  table: 'TrainingInstitutes',
  schema: s.instituteSchema,
  select: (q, a) => leftJoinLive(q, 'Countries', 'c', `${a}.CountryId`).select(`${a}.*`, 'c.Name as CountryName'),
  toRow: (i) => ({ Name: i.name, CountryId: i.countryId ?? null }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, countryId: r.CountryId, countryName: r.CountryName ?? null }),
};

export const courses: ResourceDef<z.infer<typeof s.courseSchema>> = {
  entity: 'TrainingCourse',
  table: 'TrainingCourses',
  schema: s.courseSchema,
  getById: true,
  select: (q, a) => {
    let j = leftJoinLive(q, 'TrainingTypes', 'ty', `${a}.TypeId`);
    j = leftJoinLive(j, 'TrainingResourcePersons', 'rp', `${a}.ResourcePersonId`);
    j = leftJoinLive(j, 'TrainingNeeds', 'tn', `${a}.TrainingNeedId`);
    return j.select(`${a}.*`, 'ty.Name as TypeName', 'rp.Name as ResourcePersonName', 'tn.Name as TrainingNeedName');
  },
  toRow: (i) => ({
    Name: i.name, Description: i.description ?? null, TypeId: i.typeId ?? null, DressCode: i.dressCode ?? null,
    ResourcePersonId: i.resourcePersonId ?? null, TrainingNeedId: i.trainingNeedId ?? null,
  }),
  children: [{
    key: 'expenseItems', table: 'TrainingCourseExpenseItems', parentColumn: 'TrainingCourseId',
    rows: (i) => i.expenseItems.map((e) => ({ Expense: e.expense, Amount: e.amount, PerHead: e.perHead })),
    toDto: (c) => ({ id: c.Id, expense: c.Expense, amount: Number(c.Amount), perHead: c.PerHead }),
  }],
  toDto: (r: Row) => ({
    id: r.Id, name: r.Name, description: r.Description, typeId: r.TypeId, typeName: r.TypeName ?? null, dressCode: r.DressCode,
    resourcePersonId: r.ResourcePersonId, resourcePersonName: r.ResourcePersonName ?? null,
    trainingNeedId: r.TrainingNeedId, trainingNeedName: r.TrainingNeedName ?? null, expenseItems: kids(r, 'expenseItems'),
  }),
};

export const programs: ResourceDef<z.infer<typeof s.programSchema>> = {
  entity: 'TrainingProgram',
  table: 'TrainingPrograms',
  schema: s.programSchema,
  getById: true,
  select: (q, a) => leftJoinLive(q, 'TrainingCourses', 'tc', `${a}.CourseId`).select(`${a}.*`, 'tc.Name as CourseName'),
  orderBy: [['t.StartDate', 'desc'], ['t.Name', 'asc']],
  toRow: (i) => ({
    Name: i.name, CourseId: i.courseId ?? null, RegistrationCutOffDate: d(i.registrationCutOffDate), StartDate: d(i.startDate), EndDate: d(i.endDate),
  }),
  children: [
    {
      key: 'participants', table: 'TrainingProgramParticipants', parentColumn: 'TrainingProgramId',
      select: (q) => withEmployee(q, 'c').select('c.*'),
      rows: (i) => [...new Set(i.participantEmployeeIds)].map((id) => ({ EmployeeId: id })),
      toDto: (c) => ({ id: c.Id, employeeId: c.EmployeeId, employeeName: c.EmployeeName }),
    },
    {
      key: 'sessions', table: 'TrainingProgramSessions', parentColumn: 'TrainingProgramId', orderBy: 'c.Date',
      rows: (i) => i.sessions.map((x) => ({ Date: d(x.date), Venue: x.venue ?? null, StartTime: x.startTime ?? null, EndTime: x.endTime ?? null })),
      toDto: (c) => ({ id: c.Id, date: fmtDate(c.Date as Date), venue: c.Venue, startTime: c.StartTime, endTime: c.EndTime }),
    },
  ],
  toDto: (r: Row) => ({
    id: r.Id, name: r.Name, courseId: r.CourseId, courseName: r.CourseName ?? null,
    registrationCutOffDate: fmtDate(r.RegistrationCutOffDate as Date), startDate: fmtDate(r.StartDate as Date), endDate: fmtDate(r.EndDate as Date),
    participants: kids(r, 'participants'), sessions: kids(r, 'sessions'),
  }),
};

export const needApplications: ResourceDef<z.infer<typeof s.needApplicationSchema>> = {
  entity: 'TrainingNeedApplication',
  table: 'TrainingNeedApplications',
  schema: s.needApplicationSchema,
  select: (q, a) => leftJoinLive(withEmployee(q, a), 'TrainingNeeds', 'tn', `${a}.TrainingNeedId`).select(`${a}.*`, 'tn.Name as TrainingNeedName'),
  orderBy: [['t.Id', 'desc']],
  toRow: (i) => ({
    EmployeeId: i.employeeId, TrainingNeedId: i.trainingNeedId ?? null, Objective: i.objective ?? null,
    ApprovedByName: i.approvedByName ?? null, ApprovedDate: d(i.approvedDate),
  }),
  toDto: (r: Row) => ({
    id: r.Id, employeeId: r.EmployeeId, employeeName: r.EmployeeName, fullName: r.EmployeeFullName,
    trainingNeedId: r.TrainingNeedId, trainingNeedName: r.TrainingNeedName ?? null, objective: r.Objective,
    approvedByName: r.ApprovedByName, approvedDate: fmtDate(r.ApprovedDate as Date),
  }),
};
