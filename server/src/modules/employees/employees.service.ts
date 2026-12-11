import { assertInScope, assertSubRecordVisible, filterInScope, redactEmployee, stripHiddenColumns } from '../../lib/access.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';
import type { Row } from '../../db/repository.js';
import {
  BloodGroup, CallingTitle, EmploymentBasis, EmploymentStatus, enumName, Gender, MaritalStatus, OTMethod, PaymentMethod,
  ProbationStatus, PunchMode, SalaryMethod, ShiftType, StaffCategory,
} from '../../lib/enums.js';
import { NotFoundError, ValidationError } from '../../lib/errors.js';
import { fmtDate, parseDateOnly } from '../../lib/format.js';
import { db } from '../../db/knex.js';
import { parse } from '../../lib/http.js';
import { syncEmployeeActs } from '../../lib/labourAct.js';
import { designationRepository, employeeRepository as repo, type EmployeeFilter } from './employees.repository.js';
import {
  createEmployeeSchema,
  designationSchema,
  updateDesignationSchema,
  updateEmployeeSchema,
  type CreateEmployeeInput,
  type UpdateEmployeeInput,
} from './employees.schemas.js';
import { subRecords } from './subRecords.js';

const d = (v: string | null | undefined) => (v ? parseDateOnly(v) : null);

/** Column values for a new employee; every other field starts at its default. */
export function newEmployeeRow(i: CreateEmployeeInput): Row {
  return {
    EmployeeNumber: '',
    StaffNo: i.staffNo,
    FullName: i.fullName,
    NameWithInitials: i.nameWithInitials,
    CallingTitle: i.callingTitle,
    CallingName: i.callingName,
    DateOfBirth: parseDateOnly(i.dateOfBirth),
    Gender: i.gender,
    WorkEmail: i.workEmail,
    JoinedDate: parseDateOnly(i.joinedDate),
    OrgUnitId: i.orgUnitId,
    Basis: i.basis,
    Status: EmploymentStatus.Probation,
    IsActive: true,
    MaritalStatus: 1,
    ProbationStatus: 1,
    StaffCategory: 1,
    ShiftType: 1,
    PunchMode: 1,
    SalaryMethod: 1,
    PaymentMethod: PaymentMethod.BankTransfer,
    OTMethod: 1,
    BasicSalary: 0,
    AllowWebAccess: false,
    CustomOTRate: false,
    DeductLate: false,
    DeductNoPay: false,
    FlexiHours: false,
    HolidayOT: false,
    IsResigned: false,
    PayAsDailyWage: false,
    PayEarlyOT: false,
    PayOT: false,
    EPF: false,
    ETF: false,
    Payee: false,
  };
}

export function employeeUpdateRow(i: Omit<UpdateEmployeeInput, 'id'>): Row {
  return {
    EPFNo: i.epfNo ?? null, IsActive: i.isActive,
    FullName: i.fullName, NameWithInitials: i.nameWithInitials, CallingTitle: i.callingTitle, CallingName: i.callingName,
    MaidenName: i.maidenName ?? null, OtherName: i.otherName ?? null,
    DateOfBirth: parseDateOnly(i.dateOfBirth), Gender: i.gender, NICNo: i.nicNo ?? null, NICIssuedDate: d(i.nicIssuedDate),
    BloodGroup: i.bloodGroup ?? null, NationalityId: i.nationalityId ?? null, Race: i.race ?? null, Religion: i.religion ?? null,
    MaritalStatus: i.maritalStatus, MarriedDate: d(i.marriedDate),
    LivingAddress: i.livingAddress ?? null, PermanentAddress: i.permanentAddress ?? null,
    MobilePhone: i.mobilePhone ?? null, HomePhone: i.homePhone ?? null, OfficePhone: i.officePhone ?? null, OfficeExtNo: i.officeExtNo ?? null,
    WorkEmail: i.workEmail, PersonalEmail: i.personalEmail ?? null,
    PassportNo: i.passportNo ?? null, PassportIssuedDate: d(i.passportIssuedDate), PassportExpiryDate: d(i.passportExpiryDate),
    DrivingLicenseNo: i.drivingLicenseNo ?? null, DrivingLicenseIssuedDate: d(i.drivingLicenseIssuedDate),
    DrivingLicenseExpiryDate: d(i.drivingLicenseExpiryDate),
    TINNo: i.tinNo ?? null, TINIssuedDate: d(i.tinIssuedDate),
    JoinedDate: parseDateOnly(i.joinedDate), GradeId: i.gradeId ?? null, DesignationId: i.designationId ?? null,
    Basis: i.basis, PermanentDate: d(i.permanentDate), ContractExpDate: d(i.contractExpDate),
    ProbationStatus: i.probationStatus, ProbationExpDate: d(i.probationExpDate), ProbationConfirmedDate: d(i.probationConfirmedDate),
    OrgUnitId: i.orgUnitId, Category: i.category ?? null, StaffCategory: i.staffCategory,
    DepartmentId: i.departmentId ?? null, SubDepartmentId: i.subDepartmentId ?? null,
    SupervisorId: i.supervisorId ?? null, CostCenterId: i.costCenterId ?? null,
    ShiftType: i.shiftType, ShiftScheduleId: i.shiftScheduleId ?? null, PunchMode: i.punchMode,
    IsResigned: i.isResigned, ResignedDate: d(i.resignedDate), Status: i.status,
    SalaryGradeId: i.salaryGradeId ?? null, SalaryMethod: i.salaryMethod, PaymentMethod: i.paymentMethod,
    PayOT: i.payOT, PayEarlyOT: i.payEarlyOT, HolidayOT: i.holidayOT, OTMethod: i.otMethod,
    CustomOTRate: i.customOTRate, OTRate1: i.otRate1 ?? null, OTRate2: i.otRate2 ?? null, OTRate3: i.otRate3 ?? null,
    DeductLate: i.deductLate, DeductNoPay: i.deductNoPay, FlexiHours: i.flexiHours, PayAsDailyWage: i.payAsDailyWage,
    DailyWage: i.dailyWage ?? null, PayGroupId: i.payGroupId ?? null, BasicSalary: i.basicSalary,
    TaxTableId: i.taxTableId ?? null, MemberStatusDescriptionId: i.memberStatusDescriptionId ?? null,
    OccupationalGradeDescriptionId: i.occupationalGradeDescriptionId ?? null,
    EPF: i.epf, ETF: i.etf, Payee: i.payee,
    CardNo: i.cardNo ?? null, AllowWebAccess: i.allowWebAccess, Username: i.username ?? null,
  };
}

const toDetailDto = (e: Row) => ({
  id: e.Id, staffNo: e.StaffNo, epfNo: e.EPFNo, isActive: e.IsActive,
  fullName: e.FullName, nameWithInitials: e.NameWithInitials, callingTitle: enumName(CallingTitle, e.CallingTitle), callingName: e.CallingName,
  maidenName: e.MaidenName, otherName: e.OtherName, profilePhotoPath: e.ProfilePhotoPath,
  dateOfBirth: fmtDate(e.DateOfBirth as Date), gender: enumName(Gender, e.Gender), nicNo: e.NICNo, nicIssuedDate: fmtDate(e.NICIssuedDate as Date),
  bloodGroup: enumName(BloodGroup, e.BloodGroup), nationalityId: e.NationalityId, nationalityName: e.NationalityName ?? null,
  race: e.Race, religion: e.Religion, maritalStatus: enumName(MaritalStatus, e.MaritalStatus), marriedDate: fmtDate(e.MarriedDate as Date),
  livingAddress: e.LivingAddress, permanentAddress: e.PermanentAddress,
  mobilePhone: e.MobilePhone, homePhone: e.HomePhone, officePhone: e.OfficePhone, officeExtNo: e.OfficeExtNo,
  workEmail: e.WorkEmail, personalEmail: e.PersonalEmail,
  passportNo: e.PassportNo, passportIssuedDate: fmtDate(e.PassportIssuedDate as Date), passportExpiryDate: fmtDate(e.PassportExpiryDate as Date),
  drivingLicenseNo: e.DrivingLicenseNo, drivingLicenseIssuedDate: fmtDate(e.DrivingLicenseIssuedDate as Date),
  drivingLicenseExpiryDate: fmtDate(e.DrivingLicenseExpiryDate as Date),
  tinNo: e.TINNo, tinIssuedDate: fmtDate(e.TINIssuedDate as Date),
  joinedDate: fmtDate(e.JoinedDate as Date), gradeId: e.GradeId, gradeCode: e.GradeCode ?? null,
  designationId: e.DesignationId, designationTitle: e.DesignationTitle ?? null,
  basis: enumName(EmploymentBasis, e.Basis), permanentDate: fmtDate(e.PermanentDate as Date), contractExpDate: fmtDate(e.ContractExpDate as Date),
  probationStatus: enumName(ProbationStatus, e.ProbationStatus), probationExpDate: fmtDate(e.ProbationExpDate as Date),
  probationConfirmedDate: fmtDate(e.ProbationConfirmedDate as Date),
  orgUnitId: e.OrgUnitId, orgUnitName: e.OrgUnitName ?? null, category: e.Category, staffCategory: enumName(StaffCategory, e.StaffCategory),
  departmentId: e.DepartmentId, departmentName: e.DepartmentName ?? null, subDepartmentId: e.SubDepartmentId,
  supervisorId: e.SupervisorId, supervisorName: e.SupervisorName ?? null, costCenterId: e.CostCenterId, costCenterName: e.CostCenterName ?? null,
  shiftType: enumName(ShiftType, e.ShiftType), shiftScheduleId: e.ShiftScheduleId, punchMode: enumName(PunchMode, e.PunchMode),
  isResigned: e.IsResigned, resignedDate: fmtDate(e.ResignedDate as Date), status: enumName(EmploymentStatus, e.Status),
  salaryGradeId: e.SalaryGradeId, salaryMethod: enumName(SalaryMethod, e.SalaryMethod), paymentMethod: enumName(PaymentMethod, e.PaymentMethod),
  payOT: e.PayOT, payEarlyOT: e.PayEarlyOT, holidayOT: e.HolidayOT, otMethod: enumName(OTMethod, e.OTMethod),
  customOTRate: e.CustomOTRate, otRate1: e.OTRate1, otRate2: e.OTRate2, otRate3: e.OTRate3,
  deductLate: e.DeductLate, deductNoPay: e.DeductNoPay, flexiHours: e.FlexiHours, payAsDailyWage: e.PayAsDailyWage,
  dailyWage: e.DailyWage, payGroupId: e.PayGroupId, basicSalary: e.BasicSalary,
  taxTableId: e.TaxTableId, taxTableName: e.TaxTableName ?? null,
  memberStatusDescriptionId: e.MemberStatusDescriptionId, memberStatusDescriptionName: e.MemberStatusDescriptionName ?? null,
  occupationalGradeDescriptionId: e.OccupationalGradeDescriptionId,
  occupationalGradeDescriptionName: e.OccupationalGradeDescriptionName ?? null,
  epf: e.EPF, etf: e.ETF, payee: e.Payee,
  cardNo: e.CardNo, allowWebAccess: e.AllowWebAccess, username: e.Username,
});

const bodyMismatch = () => new ValidationError(['The id in the URL does not match the request body.']);

function subDef(kind: string) {
  const def = subRecords[kind];
  if (!def) throw new NotFoundError('Endpoint', kind);
  return def;
}

export const employeeService = {
  async list(f: EmployeeFilter) {
    return (await filterInScope(await repo.list(f), (e) => e.Id as number)).map((e) => ({
      id: e.Id, staffNo: e.StaffNo, epfNo: e.EPFNo, nameWithInitials: e.NameWithInitials, fullName: e.FullName,
      designationTitle: e.DesignationTitle ?? null, orgUnitName: e.OrgUnitName ?? null, departmentName: e.DepartmentName ?? null,
      isActive: e.IsActive,
    }));
  },

  async get(id: number) {
    const e = await repo.getDetailed(id);
    if (!e) throw new NotFoundError('Employee', id);
    await assertInScope(id);
    return redactEmployee(toDetailDto(e), id);
  },

  /** The employee's Labour Act always follows their company; any value sent is overridden. */
  async create(body: unknown, by: string) {
    const id = await repo.create(newEmployeeRow(parse(createEmployeeSchema, body)), by);
    await syncEmployeeActs(db, [id as number]);
    return id;
  },

  async update(id: number, body: unknown, by: string) {
    const i = parse(updateEmployeeSchema, body);
    if (i.id !== id) throw bodyMismatch();
    await assertInScope(id);
    // Fields the user cannot see are left as they are.
    await repo.update(id, stripHiddenColumns(employeeUpdateRow(i), id), by);
    await syncEmployeeActs(db, [id]);
  },

  async remove(id: number, by: string) {
    await assertInScope(id);
    return repo.remove(id, by);
  },

  // ── Sub-records ─────────────────────────────────────────────────────────
  async listChildren(kind: string, employeeId: number) {
    const def = subDef(kind);
    await assertInScope(employeeId);
    assertSubRecordVisible(kind, employeeId);
    return (await repo.listChildren(def.table, employeeId, def.orderBy)).map(def.toDto);
  },

  async addChild(kind: string, employeeId: number, body: unknown, by: string) {
    const def = subDef(kind);
    await assertInScope(employeeId);
    assertSubRecordVisible(kind, employeeId);
    const b = (body ?? {}) as { employeeId?: unknown };
    if (b.employeeId !== undefined && Number(b.employeeId) !== employeeId) throw bodyMismatch();
    const i = parse(def.schema, body);
    if (!(await repo.exists(employeeId))) throw new NotFoundError('Employee', employeeId);
    return repo.addChild(def.table, { EmployeeId: employeeId, ...def.toRow(i) }, by);
  },

  async updateChild(kind: string, employeeId: number, id: number, body: unknown, by: string) {
    const def = subDef(kind);
    await assertInScope(employeeId);
    assertSubRecordVisible(kind, employeeId);
    const b = (body ?? {}) as { employeeId?: unknown; id?: unknown };
    if ((b.employeeId !== undefined && Number(b.employeeId) !== employeeId) || (b.id !== undefined && Number(b.id) !== id)) {
      throw bodyMismatch();
    }
    const i = parse(def.schema, body);
    await repo.updateChild(def.table, def.entity, employeeId, id, (def.toUpdateRow ?? def.toRow)(i), by);
  },

  async removeChild(kind: string, employeeId: number, id: number, by: string) {
    const def = subDef(kind);
    await assertInScope(employeeId);
    assertSubRecordVisible(kind, employeeId);
    await repo.removeChild(def.table, def.entity, employeeId, id, by);
  },

  // ── Attachments (file upload) ───────────────────────────────────────────
  async addAttachment(employeeId: number, file: Express.Multer.File, description: string | undefined, by: string) {
    await assertInScope(employeeId);
    assertSubRecordVisible('attachments', employeeId);
    if (!(await repo.exists(employeeId))) {
      await fs.rm(file.path, { force: true });
      throw new NotFoundError('Employee', employeeId);
    }
    const relativePath = `/uploads/employees/${employeeId}/${path.basename(file.path)}`;
    return repo.addChild(
      'EmployeeAttachments',
      { EmployeeId: employeeId, Name: file.originalname.slice(0, 300), FilePath: relativePath, Description: description || null },
      by,
    );
  },

  async removeAttachment(employeeId: number, id: number, by: string) {
    await assertInScope(employeeId);
    assertSubRecordVisible('attachments', employeeId);
    const rec = await repo.findChild('EmployeeAttachments', employeeId, id);
    if (rec?.FilePath) {
      const root = path.resolve(env.UPLOAD_DIR);
      const full = path.resolve(root, String(rec.FilePath).replace(/^\/?uploads\//, ''));
      // Never delete outside the upload directory.
      if (full.startsWith(root + path.sep)) await fs.rm(full, { force: true });
    }
    await repo.removeChild('EmployeeAttachments', 'EmployeeAttachment', employeeId, id, by);
  },

  // ── Designations ────────────────────────────────────────────────────────
  async listDesignations() {
    return (await designationRepository.list()).map((x) => ({
      id: x.Id, title: x.Title, code: x.Code, description: x.Description, orgUnitId: x.OrgUnitId, orgUnitName: x.OrgUnitName ?? null,
    }));
  },
  createDesignation(body: unknown, by: string) {
    const i = parse(designationSchema, body);
    return designationRepository.create({ Title: i.title, Code: i.code, OrgUnitId: i.orgUnitId, Description: i.description ?? null }, by);
  },
  async updateDesignation(id: number, body: unknown, by: string) {
    const i = parse(updateDesignationSchema, body);
    if (i.id !== id) throw bodyMismatch();
    await designationRepository.update(
      id,
      {
        Title: i.title,
        Description: i.description ?? null,
        ...(i.code ? { Code: i.code } : {}),
        ...(i.orgUnitId ? { OrgUnitId: i.orgUnitId } : {}),
      },
      by,
    );
  },
  removeDesignation: (id: number, by: string) => designationRepository.remove(id, by),
};
