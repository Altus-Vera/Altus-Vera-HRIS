import { assertInScope, filterInScope, isOwnRecord } from '../../lib/access.js';
import { LifecycleStatus, lifecycleStatusName } from '../../lib/enums.js';
import { db } from '../../db/knex.js';
import { BusinessRuleError, NotFoundError, ValidationError } from '../../lib/errors.js';
import { syncEmployeeActs } from '../../lib/labourAct.js';
import { applyApproved, CHANGE_FIELDS, prepareChanges } from './lifecycleChanges.js';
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
    if (!CHANGE_FIELDS[i.fieldName]) {
      throw new ValidationError([`'FieldName' must be one of: ${Object.keys(CHANGE_FIELDS).join(', ')}.`]);
    }
    if (!(await repo.find('LifecycleApplicationTypes', typeId))) throw new NotFoundError('LifecycleApplicationType', typeId);
    return repo.insert('LifecycleApplicationTypeFields', { TypeId: typeId, FieldName: i.fieldName, IsMandatory: i.isMandatory }, by);
  },
  updateTypeField(id: number, body: unknown, by: string) {
    const i = parse(s.typeFieldSchema, body);
    if (!CHANGE_FIELDS[i.fieldName]) throw new ValidationError([`'FieldName' must be one of: ${Object.keys(CHANGE_FIELDS).join(', ')}.`]);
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
    return (await filterInScope(await repo.applications(st), (a) => a.EmployeeId as number)).map(listDto);
  },
  async getApplication(id: number) {
    const [a] = await repo.applications(undefined, id);
    if (!a) return null;
    await assertInScope(a.EmployeeId as number);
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
  /** Fields an application can change, for the application form. */
  changeFields: () => Object.entries(CHANGE_FIELDS).map(([key, f]) => ({ key, label: f.label })),

  async createApplication(body: unknown, by: string) {
    const i = parse(s.applicationSchema, body);
    await assertInScope(i.employeeId);
    if (i.effectiveDate < i.date) throw new ValidationError(["'EffectiveDate' must be on or after the application date."]);
    const changes = await prepareChanges(db, i.employeeId, i.changes ?? []);
    const pending = await db('LifecycleApplications').where({ EmployeeId: i.employeeId, TypeId: i.typeId, Status: LifecycleStatus.Pending, IsDeleted: false }).first('Id');
    if (pending) throw new BusinessRuleError('This employee already has a pending application of this type.');
    const id = await repo.insert('LifecycleApplications', {
      EmployeeId: i.employeeId, TypeId: i.typeId, ReasonId: i.reasonId, Date: parseDateOnly(i.date),
      EffectiveDate: parseDateOnly(i.effectiveDate), Notes: i.notes ?? null, Status: LifecycleStatus.Pending,
    }, by);
    for (const c of changes) await repo.insert('LifecycleApplicationChanges', { ApplicationId: id, ...c }, by);
    return id;
  },
  async updateApplication(id: number, body: unknown, by: string) {
    const i = parse(s.updateApplicationSchema, body);
    const app = await this.pendingApplication(id, 'edited');
    if (i.effectiveDate < i.date) throw new ValidationError(["'EffectiveDate' must be on or after the application date."]);
    await repo.update('LifecycleApplications', 'LifecycleApplication', id, {
      TypeId: i.typeId, ReasonId: i.reasonId, Date: parseDateOnly(i.date), EffectiveDate: parseDateOnly(i.effectiveDate), Notes: i.notes ?? null,
    }, by);
    if (i.changes) {
      const rows = await prepareChanges(db, app.EmployeeId as number, i.changes);
      await db('LifecycleApplicationChanges').where({ ApplicationId: id }).update({ IsDeleted: true, UpdatedAt: new Date(), UpdatedBy: by });
      for (const c of rows) await repo.insert('LifecycleApplicationChanges', { ApplicationId: id, ...c }, by);
    }
  },
  async removeApplication(id: number, by: string) {
    await this.pendingApplication(id, 'deleted');
    await repo.remove('LifecycleApplications', 'LifecycleApplication', id, by);
  },
  async pendingApplication(id: number, action: string) {
    const app = await repo.find('LifecycleApplications', id);
    if (!app) throw new NotFoundError('LifecycleApplication', id);
    await assertInScope(app.EmployeeId as number);
    if (app.Status !== LifecycleStatus.Pending) throw new BusinessRuleError(`Only pending applications can be ${action}.`);
    return app;
  },
  /** Approval applies the application to the employee (see lifecycleChanges.applyApproved). */
  async approveApplication(id: number, body: unknown, by: string) {
    const i = parse(s.approveSchema, body);
    const app = await this.pendingApplication(id, 'approved');
    // Segregation of duties: nobody approves their own promotion, transfer or confirmation.
    if (isOwnRecord(app.EmployeeId as number)) throw new BusinessRuleError('You cannot approve your own application.');
    const [type, changes, fields] = await Promise.all([
      repo.find('LifecycleApplicationTypes', app.TypeId as number),
      repo.changes(id),
      repo.typeFields(app.TypeId as number),
    ]);
    await db.transaction(async (trx) => {
      await applyApproved(trx, { EmployeeId: app.EmployeeId as number, EffectiveDate: app.EffectiveDate as Date }, String(type?.Name ?? ''),
        changes.map((c) => ({ FieldName: c.FieldName as string, NewValue: c.NewValue as string | null })),
        fields.filter((f) => f.IsMandatory).map((f) => f.FieldName as string), by);
      await trx('LifecycleApplications').where({ Id: id }).update({
        Status: LifecycleStatus.Approved, ApprovedBy: i.approvedBy || by, ApprovedAt: utcNow(), UpdatedAt: new Date(), UpdatedBy: by,
      });
    });
    await syncEmployeeActs(db, [app.EmployeeId as number]);
  },
  async rejectApplication(id: number, body: unknown, by: string) {
    const i = parse(s.rejectSchema, body);
    await this.pendingApplication(id, 'rejected');
    await repo.update('LifecycleApplications', 'LifecycleApplication', id, { Status: LifecycleStatus.Rejected, RejectionReason: i.rejectionReason }, by);
  },

  // Changes
  async addChange(applicationId: number, body: unknown, by: string) {
    const i = parse(s.changeSchema, body);
    const app = await this.pendingApplication(applicationId, 'changed');
    const [row] = await prepareChanges(db, app.EmployeeId as number, [{ fieldName: i.fieldName, newValue: i.newValue ?? '' }]);
    return repo.insert('LifecycleApplicationChanges', { ApplicationId: applicationId, ...row }, by);
  },
  updateChange(id: number, body: unknown, by: string) {
    const i = parse(s.changeSchema, body);
    return repo.update('LifecycleApplicationChanges', 'LifecycleApplicationChange', id, {
      FieldName: i.fieldName, OldValue: i.oldValue ?? null, NewValue: i.newValue ?? null,
    }, by);
  },
  removeChange: (id: number, by: string) => repo.remove('LifecycleApplicationChanges', 'LifecycleApplicationChange', id, by),
};
