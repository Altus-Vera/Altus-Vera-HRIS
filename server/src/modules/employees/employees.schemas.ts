import { z } from 'zod';
import {
  BloodGroup, CallingTitle, EmploymentBasis, EmploymentStatus, Gender, MaritalStatus, OTMethod, PaymentMethod,
  ProbationStatus, PunchMode, SalaryMethod, ShiftType, StaffCategory,
} from '../../lib/enums.js';
import { zDate, zId, zName, zOptDate, zOptId, zOptStr } from '../../lib/http.js';

const pastDate = (msg: string) =>
  zDate.refine((v) => new Date(`${v.slice(0, 10)}T00:00:00Z`) < todayUtc(), msg);
const notFuture = (msg: string) =>
  zDate.refine((v) => new Date(`${v.slice(0, 10)}T00:00:00Z`) <= todayUtc(), msg);
const todayUtc = () => {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
};

const email = z.string().trim().min(1, 'must not be empty.').max(200).pipe(z.email('is not a valid email address.'));
/** Accepts an option by name (as the web form sends it) or by its stored number. */
const toEnumValue = (e: Record<string, number>) => (v: unknown) => {
  if (typeof v !== 'string') return v;
  const key = Object.keys(e).find((k) => k.toLowerCase() === v.trim().toLowerCase());
  return key ? e[key] : /^\d+$/.test(v.trim()) ? Number(v) : v;
};
const inEnum = (e: Record<string, number>) => z.number().int().refine((n) => Object.values(e).includes(n), {
  message: `must be one of ${Object.keys(e).join(', ')}.`,
});
const ev = (e: Record<string, number>) => z.preprocess(toEnumValue(e), inEnum(e));
const optEv = (e: Record<string, number>) => z.preprocess((v) => (v === '' ? null : toEnumValue(e)(v)), inEnum(e).nullish());
const optDecimal = z.number().finite().nullish();

export const createEmployeeSchema = z.object({
  staffNo: z.number().int().positive('must be greater than 0.'),
  fullName: zName(200),
  nameWithInitials: zName(100),
  callingTitle: ev(CallingTitle),
  callingName: zName(100),
  dateOfBirth: pastDate('must be in the past.'),
  gender: ev(Gender),
  workEmail: email,
  joinedDate: notFuture('must not be in the future.'),
  orgUnitId: zId,
  basis: ev(EmploymentBasis),
});
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z.object({
  id: zId,
  epfNo: zOptStr(50),
  isActive: z.boolean(),
  fullName: zName(200),
  nameWithInitials: zName(100),
  callingTitle: ev(CallingTitle),
  callingName: zName(100),
  maidenName: zOptStr(100),
  otherName: zOptStr(100),
  dateOfBirth: zDate,
  gender: ev(Gender),
  nicNo: zOptStr(20),
  nicIssuedDate: zOptDate,
  bloodGroup: optEv(BloodGroup),
  nationalityId: zOptId,
  race: zOptStr(100),
  religion: zOptStr(100),
  maritalStatus: ev(MaritalStatus),
  marriedDate: zOptDate,
  livingAddress: zOptStr(500),
  permanentAddress: zOptStr(500),
  mobilePhone: zOptStr(30),
  homePhone: zOptStr(30),
  officePhone: zOptStr(30),
  officeExtNo: zOptStr(10),
  workEmail: email,
  personalEmail: zOptStr(200),
  passportNo: zOptStr(30),
  passportIssuedDate: zOptDate,
  passportExpiryDate: zOptDate,
  drivingLicenseNo: zOptStr(30),
  drivingLicenseIssuedDate: zOptDate,
  drivingLicenseExpiryDate: zOptDate,
  tinNo: zOptStr(30),
  tinIssuedDate: zOptDate,
  joinedDate: zDate,
  gradeId: zOptId,
  designationId: zOptId,
  basis: ev(EmploymentBasis),
  permanentDate: zOptDate,
  contractExpDate: zOptDate,
  probationStatus: ev(ProbationStatus),
  probationExpDate: zOptDate,
  probationConfirmedDate: zOptDate,
  orgUnitId: zId,
  category: zOptStr(100),
  staffCategory: ev(StaffCategory),
  departmentId: zOptId,
  subDepartmentId: zOptId,
  supervisorId: zOptId,
  costCenterId: zOptId,
  shiftType: ev(ShiftType),
  shiftScheduleId: zOptId,
  punchMode: ev(PunchMode),
  isResigned: z.boolean(),
  resignedDate: zOptDate,
  status: ev(EmploymentStatus),
  salaryGradeId: zOptId,
  salaryMethod: ev(SalaryMethod),
  paymentMethod: ev(PaymentMethod),
  payOT: z.boolean(),
  payEarlyOT: z.boolean(),
  holidayOT: z.boolean(),
  otMethod: ev(OTMethod),
  customOTRate: z.boolean(),
  otRate1: optDecimal,
  otRate2: optDecimal,
  otRate3: optDecimal,
  deductLate: z.boolean(),
  deductNoPay: z.boolean(),
  flexiHours: z.boolean(),
  payAsDailyWage: z.boolean(),
  dailyWage: optDecimal,
  payGroupId: zOptId,
  basicSalary: z.number().finite(),
  taxTableId: zOptId,
  memberStatusDescriptionId: zOptId,
  occupationalGradeDescriptionId: zOptId,
  epf: z.boolean(),
  etf: z.boolean(),
  payee: z.boolean(),
  cardNo: zOptStr(50),
  allowWebAccess: z.boolean(),
  username: zOptStr(100),
});
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

export const designationSchema = z.object({
  title: zName(150),
  code: zName(20),
  orgUnitId: zId,
  description: zOptStr(500),
});
export const updateDesignationSchema = z.object({
  id: zId,
  title: zName(150),
  description: zOptStr(500),
  code: zName(20).optional(),
  orgUnitId: zId.optional(),
});
