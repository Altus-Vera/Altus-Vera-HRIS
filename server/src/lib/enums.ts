/** Numeric enum values stored in the database, with their display names. */
const nameOf = (map: Record<number, string>) => (v: number | null | undefined): string =>
  v === null || v === undefined ? '' : (map[v] ?? String(v));

export const Gender = { Male: 1, Female: 2, Other: 3, PreferNotToSay: 4 } as const;
export const genderName = nameOf({ 1: 'Male', 2: 'Female', 3: 'Other', 4: 'PreferNotToSay' });

export const EmploymentStatus = { Active: 1, Probation: 2, Suspended: 3, Resigned: 4, Terminated: 5, Retired: 6 } as const;
export const employmentStatusName = nameOf({ 1: 'Active', 2: 'Probation', 3: 'Suspended', 4: 'Resigned', 5: 'Terminated', 6: 'Retired' });

export const EmploymentBasis = { Permanent: 1, Contract: 2, Casual: 3 } as const;
export const basisName = nameOf({ 1: 'Permanent', 2: 'Contract', 3: 'Casual' });

export const PaymentMethod = { BankTransfer: 1, Cash: 2, Cheque: 3 } as const;
export const paymentMethodName = nameOf({ 1: 'BankTransfer', 2: 'Cash', 3: 'Cheque' });

export const CallingTitle = { Mr: 1, Mrs: 2, Miss: 3, Dr: 4, Rev: 5, Prof: 6 } as const;

export const LeaveStatus = { Pending: 1, Approved: 2, Rejected: 3, Cancelled: 4 } as const;
export const leaveStatusName = nameOf({ 1: 'Pending', 2: 'Approved', 3: 'Rejected', 4: 'Cancelled' });

export const LifecycleStatus = { Pending: 0, Approved: 1, Rejected: 2 } as const;
export const lifecycleStatusName = nameOf({ 0: 'Pending', 1: 'Approved', 2: 'Rejected' });

export const PayrollStatus = { Draft: 1, Processing: 2, Processed: 3, Approved: 4, Paid: 5, Cancelled: 6 } as const;

/** Case-insensitive lookup of an enum value by name; returns `fallback` when not matched. */
export const parseEnum = <T extends Record<string, number>>(e: T, name: string | undefined, fallback: number): number => {
  if (!name) return fallback;
  const key = Object.keys(e).find((k) => k.toLowerCase() === name.trim().toLowerCase());
  if (key) return e[key];
  const n = Number(name);
  return Number.isInteger(n) && Object.values(e).includes(n) ? n : fallback;
};

// Employee option sets (values match the database).
export const MaritalStatus = { Single: 1, Married: 2, Divorced: 3, Widowed: 4 } as const;
export const ProbationStatus = { Probation: 1, Confirmed: 2 } as const;
export const StaffCategory = { OfficeStaff: 1, Labourer: 2, TemporaryLabourer: 3, Rep: 4 } as const;
export const ShiftType = { Shift: 1, Roster: 2 } as const;
export const PunchMode = { LastOut: 1, SpecificOut: 2 } as const;
/** Labour law the employee is paid under: Shop and Office Employees Act or a Wages Board ordinance. */
export const SalaryMethod = { ShopAndOffice: 1, WagesBoard: 2 } as const;
export const OTMethod = { Auto: 1, Custom: 2 } as const;
export const BloodGroup = { OPositive: 1, BPositive: 2, APositive: 3, ABPositive: 4, ONegative: 5, BNegative: 6, ANegative: 7, ABNegative: 8 } as const;

/** Name of an enum value, or the number itself when it has no name (null stays null). */
export const enumName = (e: Record<string, number>, v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  return Object.keys(e).find((k) => e[k] === Number(v)) ?? String(v);
};
