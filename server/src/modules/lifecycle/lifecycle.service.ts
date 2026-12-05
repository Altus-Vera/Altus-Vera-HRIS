import { LifecycleStatus, lifecycleStatusName } from '../../lib/enums.js';
import { NotFoundError } from '../../lib/errors.js';
import { fmtDate, fmtDateTime, parseDateOnly, utcNow } from '../../lib/format.js';
import { parse } from '../../lib/http.js';
import { lifecycleRepository as repo } from './lifecycle.repository.js';
import * as s from './lifecycle.schemas.js';
import type { Row } from '../../db/repository.js';

const listDto = (a: Row) => ({
  id: a.Id, employeeId: a.EmployeeId, employeeName: a.FullName ?? '',
  typeId: a.TypeId, typeName: a.TypeName ?? '', reasonId: a.ReasonId, reasonName: a.ReasonName ?? '',
  date: fmtDate(a.Date as Date), effectiveDate: fmtDate(a.EffectiveDate as Date),
  status: lifecycleStatusName(a.Status as number),
});

export const lifecycleService = {
  // Reasons
  async listReasons() {
    return (await repo.listByName('LifecycleReasons')).map((r) => ({ id: r.Id, name: r.Name }));
  },
  createReason: (body: unknown, by: string) => repo.insert('LifecycleReasons', { Name: parse(s.nameSchema, body).name }, by),
  updateReason: (id: number, body: unknown, by: string) =>
    repo.update('LifecycleReasons', 'LifecycleReason', id, { Name: parse(s.nameSchema, body).name }, by),
  removeReason: (id: number, by: string) => repo.remove('LifecycleReasons', 'LifecycleReason', id, by),

  // Application types
  async listTypes() {
    return (await repo.listByName('LifecycleApplicationTypes')).map((r) => ({ id: r.Id, name: r.Name }));
  },
  async getType(id: number) {
    const t = await repo.find('LifecycleApplicationTypes', id);
    if (!t) return null;
    const [fields, reasons] = await Promise.all([repo.typeFields(id), repo.typeReasons(id)]);
    return {
      id: t.Id,
      name: t.Name,
      fields: fields.map((f) => ({ id: f.Id, fieldName: f.FieldName, isMandatory: f.IsMandatory })),
      reasons: reasons.map((r) => ({ id: r.Id, reasonId: r.ReasonId, reasonName: r.ReasonName ?? '' })),
    };
  },
  createType: (body: unknown, by: string) => repo.insert('LifecycleApplicationTypes', { Name: parse(s.nameSchema, body).name }, by),
  updateType: (id: number, body: unknown, by: string) =>
    repo.update('LifecycleApplicationTypes', 'LifecycleApplicationType', id, { Name: parse(s.nameSchema, body).name }, by),
  removeType: (id: number, by: string) => repo.remove('LifecycleApplicationTypes', 'LifecycleApplicationType', id, by),

  async addTypeField(typeId: number, body: unknown, by: string) {
    const i = parse(s.typeFieldSchema, body);
    if (!(await repo.find('LifecycleApplicationTypes', typeId))) throw new NotFoundError('LifecycleApplicationType', typeId);
    return repo.insert('LifecycleApplicationTypeFields', { TypeId: typeId, FieldName: i.fieldName, IsMandatory: i.isMandatory }, by);
  },
  updateTypeField(id: number, body: unknown, by: string) {
    const i = parse(s.typeFieldSchema, body);
    return repo.update('LifecycleApplicationTypeFields', 'LifecycleApplicationTypeField', id, { FieldName: i.fieldName, IsMandatory: i.isMandatory }, by);
  },
  removeTypeField: (id: number, by: string) => repo.remove('LifecycleApplicationTypeFields', 'LifecycleApplicationTypeField', id, by),
  addTypeReason(typeId: number, body: unknown, by: string) {
    const i = parse(s.typeReasonSchema, body);
    return repo.insert('LifecycleApplicationTypeReasons', { TypeId: typeId, ReasonId: i.reasonId }, by);
  },
  removeTypeReason: (id: number, by: string) => repo.remove('LifecycleApplicationTypeReasons', 'LifecycleApplicationTypeReason', id, by),

  // Applications
  async listApplications(status?: string) {
    const st = status === 'Pending' ? LifecycleStatus.Pending : status === 'Approved' ? LifecycleStatus.Approved
      : status === 'Rejected' ? LifecycleStatus.Rejected : undefined;
    return (await repo.applications(st)).map(listDto);
  },
  async getApplication(id: number) {
    const [a] = await repo.applications(undefined, id);
    if (!a) return null;
    const changes = await repo.changes(id);
    return {
      ...listDto(a),
      notes: a.Notes,
      status: lifecycleStatusName(a.Status as number),
      approvedBy: a.ApprovedBy,
      approvedAt: fmtDateTime(a.ApprovedAt as Date),
      rejectionReason: a.RejectionReason,
      changes: changes.map((c) => ({ id: c.Id, fieldName: c.FieldName, oldValue: c.OldValue, newValue: c.NewValue })),
    };
  },
  createApplication(body: unknown, by: string) {
    const i = parse(s.applicationSchema, body);
    return repo.insert('LifecycleApplications', {
      EmployeeId: i.employeeId, TypeId: i.typeId, ReasonId: i.reasonId, Date: parseDateOnly(i.date),
      EffectiveDate: parseDateOnly(i.effectiveDate), Notes: i.notes ?? null, Status: LifecycleStatus.Pending,
    }, by);
  },
  updateApplication(id: number, body: unknown, by: string) {
    const i = parse(s.updateApplicationSchema, body);
    return repo.update('LifecycleApplications', 'LifecycleApplication', id, {
      TypeId: i.typeId, ReasonId: i.reasonId, Date: parseDateOnly(i.date), EffectiveDate: parseDateOnly(i.effectiveDate), Notes: i.notes ?? null,
    }, by);
  },
  removeApplication: (id: number, by: string) => repo.remove('LifecycleApplications', 'LifecycleApplication', id, by),
  approveApplication(id: number, body: unknown, by: string) {
    const i = parse(s.approveSchema, body);
    return repo.update('LifecycleApplications', 'LifecycleApplication', id, {
      Status: LifecycleStatus.Approved, ApprovedBy: i.approvedBy || by, ApprovedAt: utcNow(),
    }, by);
  },
  rejectApplication(id: number, body: unknown, by: string) {
    const i = parse(s.rejectSchema, body);
    return repo.update('LifecycleApplications', 'LifecycleApplication', id, { Status: LifecycleStatus.Rejected, RejectionReason: i.rejectionReason }, by);
  },

  // Changes
  addChange(applicationId: number, body: unknown, by: string) {
    const i = parse(s.changeSchema, body);
    return repo.insert('LifecycleApplicationChanges', {
      ApplicationId: applicationId, FieldName: i.fieldName, OldValue: i.oldValue ?? null, NewValue: i.newValue ?? null,
    }, by);
  },
  updateChange(id: number, body: unknown, by: string) {
    const i = parse(s.changeSchema, body);
    return repo.update('LifecycleApplicationChanges', 'LifecycleApplicationChange', id, {
      FieldName: i.fieldName, OldValue: i.oldValue ?? null, NewValue: i.newValue ?? null,
    }, by);
  },
  removeChange: (id: number, by: string) => repo.remove('LifecycleApplicationChanges', 'LifecycleApplicationChange', id, by),
};
