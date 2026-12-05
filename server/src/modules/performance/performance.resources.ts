import type { z } from 'zod';
import { leftJoinLive, type Row } from '../../db/repository.js';
import { kids, type ResourceDef } from '../../lib/crud.js';
import { fmtDate, parseDateOnly } from '../../lib/format.js';
import { employeeDto, nameOnly, withEmployee } from '../../lib/joins.js';
import * as s from './performance.schemas.js';

const num = (v: unknown) => Number(v ?? 0);
const d = (v: string) => parseDateOnly(v);

export const scales: ResourceDef<z.infer<typeof s.scaleSchema>> = {
  entity: 'PerformanceScale',
  table: 'PerformanceScales',
  schema: s.scaleSchema,
  toRow: (i) => ({ Name: i.name }),
  children: [{
    key: 'values', table: 'PerformanceScaleValues', parentColumn: 'PerformanceScaleId', orderBy: 'c.Value',
    rows: (i) => i.values.map((v) => ({ Value: v.value, Label: v.label })),
    toDto: (c) => ({ id: c.Id, value: num(c.Value), label: c.Label }),
  }],
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, values: kids(r, 'values') }),
};

export const competencyGroups: ResourceDef<z.infer<typeof s.describedSchema>> = {
  entity: 'CompetencyGroup',
  table: 'CompetencyGroups',
  schema: s.describedSchema,
  toRow: (i) => ({ Name: i.name, Description: i.description }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, description: r.Description }),
};

export const competencyAreas: ResourceDef<z.infer<typeof s.competencyAreaSchema>> = {
  entity: 'CompetencyArea',
  table: 'CompetencyAreas',
  schema: s.competencyAreaSchema,
  select: (q, a) => leftJoinLive(q, 'CompetencyGroups', 'g', `${a}.CompetencyGroupId`).select(`${a}.*`, 'g.Name as GroupName'),
  toRow: (i) => ({ Name: i.name, Description: i.description, CompetencyGroupId: i.competencyGroupId }),
  toDto: (r: Row) => ({
    id: r.Id, name: r.Name, description: r.Description, competencyGroupId: r.CompetencyGroupId, competencyGroupName: r.GroupName ?? '',
  }),
};

export const competencies: ResourceDef<z.infer<typeof s.competencySchema>> = {
  entity: 'Competency',
  table: 'Competencies',
  schema: s.competencySchema,
  select: (q, a) => {
    const j = leftJoinLive(q, 'CompetencyAreas', 'ca', `${a}.CompetencyAreaId`);
    return leftJoinLive(j, 'PerformanceScales', 'ps', `${a}.PerformanceScaleId`).select(`${a}.*`, 'ca.Name as AreaName', 'ps.Name as ScaleName');
  },
  toRow: (i) => ({ Name: i.name, Description: i.description, CompetencyAreaId: i.competencyAreaId, PerformanceScaleId: i.performanceScaleId }),
  children: [{
    key: 'scaleValues', table: 'CompetencyScaleValues', parentColumn: 'CompetencyId', orderBy: 'c.Value',
    rows: (i) => i.scaleValues.map((v) => ({ Value: v.value, Label: v.label, Description: v.description })),
    toDto: (c) => ({ id: c.Id, value: num(c.Value), label: c.Label, description: c.Description }),
  }],
  toDto: (r: Row) => ({
    id: r.Id, name: r.Name, description: r.Description, competencyAreaId: r.CompetencyAreaId, competencyAreaName: r.AreaName ?? '',
    performanceScaleId: r.PerformanceScaleId, performanceScaleName: r.ScaleName ?? '', scaleValues: kids(r, 'scaleValues'),
  }),
};

export const proficiencyProfiles: ResourceDef<z.infer<typeof s.proficiencyProfileSchema>> = {
  entity: 'ProficiencyProfile',
  table: 'ProficiencyProfiles',
  schema: s.proficiencyProfileSchema,
  select: (q, a) => leftJoinLive(q, 'Designations', 'dg', `${a}.DesignationId`).select(`${a}.*`, 'dg.Title as DesignationTitle'),
  toRow: (i) => ({ Name: i.name, DesignationId: i.designationId ?? i.designationName ?? null, Description: i.description }),
  children: [{
    key: 'competencies', table: 'ProficiencyProfileCompetencies', parentColumn: 'ProficiencyProfileId',
    select: (q) => leftJoinLive(q, 'Competencies', 'cm', 'c.CompetencyId').select('c.*', 'cm.Name as CompetencyName'),
    rows: (i) => i.competencies.map((c) => ({
      CompetencyId: c.competencyId, CompetencyScaleName: c.competencyScaleName, CompetencyScaleValue: c.competencyScaleValue,
    })),
    toDto: (c) => ({
      id: c.Id, competencyId: c.CompetencyId, competencyName: c.CompetencyName ?? '', competencyScaleName: c.CompetencyScaleName,
      competencyScaleValue: c.CompetencyScaleValue,
    }),
  }],
  toDto: (r: Row) => ({
    id: r.Id, name: r.Name, designationId: r.DesignationId, designationName: r.DesignationTitle ?? '', description: r.Description,
    competencies: kids(r, 'competencies'),
  }),
};

export const evaluations: ResourceDef<z.infer<typeof s.evaluationSchema>> = {
  entity: 'PerformanceEvaluation',
  table: 'PerformanceEvaluations',
  schema: s.evaluationSchema,
  orderBy: [['t.Year', 'desc'], ['t.Name', 'asc']],
  toRow: (i) => ({
    Name: i.name, Description: i.description, Year: i.year, StartDate: d(i.startDate), EndDate: d(i.endDate), EvaluationMethod: i.evaluationMethod,
    SelfWeightage: i.selfWeightage, SupervisorWeightage: i.supervisorWeightage, PeerWeightage: i.peerWeightage, SubordinateWeightage: i.subordinateWeightage,
  }),
  children: [
    {
      key: 'employees', table: 'PerformanceEvaluationEmployees', parentColumn: 'PerformanceEvaluationId',
      select: (q) => withEmployee(q, 'c').select('c.*'),
      rows: (i) => [...new Set(i.employees.map((e) => e.employeeId))].map((id) => ({ EmployeeId: id })),
      toDto: (c) => ({ id: c.Id, employeeId: c.EmployeeId, employeeName: c.EmployeeName, employeeNo: c.EmployeeNo }),
    },
    {
      key: 'stages', table: 'PerformanceEvaluationStages', parentColumn: 'PerformanceEvaluationId', orderBy: 'c.Order',
      rows: (i) => i.stages.map((st, n) => ({ Name: st.name, StartDate: d(st.startDate), EndDate: d(st.endDate), Order: st.order || n + 1 })),
      toDto: (c) => ({ id: c.Id, name: c.Name, startDate: fmtDate(c.StartDate as Date), endDate: fmtDate(c.EndDate as Date), order: c.Order }),
    },
  ],
  toDto: (r: Row) => ({
    id: r.Id, name: r.Name, description: r.Description, year: r.Year, startDate: fmtDate(r.StartDate as Date), endDate: fmtDate(r.EndDate as Date),
    evaluationMethod: r.EvaluationMethod, selfWeightage: num(r.SelfWeightage), supervisorWeightage: num(r.SupervisorWeightage),
    peerWeightage: num(r.PeerWeightage), subordinateWeightage: num(r.SubordinateWeightage),
    employees: kids(r, 'employees'), stages: kids(r, 'stages'),
  }),
};

export const goalGroups: ResourceDef<z.infer<typeof s.nameSchema>> = nameOnly('GoalGroup', 'GoalGroups', s.nameSchema);

export const goalProposals: ResourceDef<z.infer<typeof s.goalProposalSchema>> = {
  entity: 'GoalProposal',
  table: 'GoalProposals',
  schema: s.goalProposalSchema,
  select: (q, a) => leftJoinLive(withEmployee(q, a), 'PerformanceEvaluations', 'pe', `${a}.PerformanceEvaluationId`).select(`${a}.*`, 'pe.Name as EvaluationName'),
  orderBy: [['t.Id', 'desc']],
  toRow: (i) => ({ PerformanceEvaluationId: i.performanceEvaluationId, EmployeeId: i.employeeId, FromDate: d(i.from), ToDate: d(i.to) }),
  children: [{
    key: 'items', table: 'GoalProposalItems', parentColumn: 'GoalProposalId',
    select: (q) => leftJoinLive(q, 'GoalGroups', 'gg', 'c.GoalGroupId').select('c.*', 'gg.Name as GoalGroupName'),
    rows: (i) => i.items.map((it) => ({ GoalGroupId: it.goalGroupId, Description: it.description, Weight: it.weight })),
    toDto: (c) => ({ id: c.Id, goalGroupId: c.GoalGroupId, goalGroupName: c.GoalGroupName ?? '', description: c.Description, weight: num(c.Weight) }),
  }],
  toDto: (r: Row) => ({
    id: r.Id, performanceEvaluationId: r.PerformanceEvaluationId, performanceEvaluationName: r.EvaluationName ?? '',
    employeeId: r.EmployeeId, employeeName: r.EmployeeName, employeeNo: r.EmployeeNo,
    from: fmtDate(r.FromDate as Date), to: fmtDate(r.ToDate as Date), items: kids(r, 'items'),
  }),
};

export const assessmentSheets: ResourceDef<z.infer<typeof s.assessmentSheetSchema>> = {
  entity: 'AssessmentSheet',
  table: 'AssessmentSheets',
  schema: s.assessmentSheetSchema,
  select: (q, a) => {
    const j = leftJoinLive(withEmployee(q, a), 'PerformanceEvaluations', 'pe', `${a}.PerformanceEvaluationId`);
    return leftJoinLive(j, 'PerformanceEvaluationStages', 'st', `${a}.PerformanceEvaluationStageId`)
      .select(`${a}.*`, 'pe.Name as EvaluationName', 'st.Name as StageName');
  },
  orderBy: [['t.Id', 'desc']],
  toRow: (i) => ({ PerformanceEvaluationId: i.performanceEvaluationId, PerformanceEvaluationStageId: i.performanceEvaluationStageId, EmployeeId: i.employeeId }),
  toDto: (r: Row) => ({
    id: r.Id, performanceEvaluationId: r.PerformanceEvaluationId, performanceEvaluationName: r.EvaluationName ?? '',
    performanceEvaluationStageId: r.PerformanceEvaluationStageId, stageName: r.StageName ?? '', ...employeeDto(r),
  }),
};
