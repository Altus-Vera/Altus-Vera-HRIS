/** Demo reference data and employees for a fresh database (`npm run seed`). */

export const ORG_UNITS = [
  { abbr: 'HO', name: 'Head Office', address: 'No. 10, Galle Road, Colombo 03', phone: '+94112345678', email: 'info@altusvera.lk', isCompany: true },
  { abbr: 'IT', name: 'IT Division', address: 'Head Office', email: 'it@altusvera.lk' },
  { abbr: 'HR', name: 'HR Division', address: 'Head Office', email: 'hr@altusvera.lk' },
  { abbr: 'FIN', name: 'Finance Division', address: 'Head Office', email: 'finance@altusvera.lk' },
  { abbr: 'SLS', name: 'Sales Division', address: 'Head Office', email: 'sales@altusvera.lk' },
  { abbr: 'OPS', name: 'Operations Division', address: 'Head Office', email: 'operations@altusvera.lk' },
] as const;

export const DEPARTMENTS: Array<[string, string]> = [
  ['Software Development', 'IT'], ['Infrastructure', 'IT'], ['Human Resources', 'HR'], ['Payroll', 'HR'],
  ['Accounts', 'FIN'], ['Internal Audit', 'FIN'], ['Sales', 'SLS'], ['Marketing', 'SLS'],
  ['Procurement', 'OPS'], ['Administration', 'OPS'],
];

export const DESIGNATIONS: Array<[string, string, string]> = [
  ['Chief Executive Officer', 'CEO', 'HO'], ['Chief Technology Officer', 'CTO', 'IT'], ['Chief Financial Officer', 'CFO', 'FIN'],
  ['HR Manager', 'HRM', 'HR'], ['Senior Software Engineer', 'SSE', 'IT'], ['Junior Software Engineer', 'JSE', 'IT'],
  ['DevOps Engineer', 'DOE', 'IT'], ['Accounts Executive', 'ACEX', 'FIN'], ['Accounts Officer', 'ACO', 'FIN'],
  ['Sales Executive', 'SEX', 'SLS'], ['Sales Officer', 'SOF', 'SLS'], ['System Administrator', 'SYS', 'IT'],
  ['HR Officer', 'HRO', 'HR'], ['Administrative Officer', 'ADM', 'OPS'], ['Procurement Officer', 'PRO', 'OPS'],
];

export const GRADES = ['Grade A – Executive', 'Grade B – Senior', 'Grade C – Mid', 'Grade D – Junior', 'Grade E – Trainee'];

export const COST_CENTERS: Array<[string, string, string]> = [
  ['CC-IT', 'IT Cost Center', 'IT'], ['CC-HR', 'HR Cost Center', 'HR'], ['CC-FIN', 'Finance Cost Center', 'FIN'],
  ['CC-SLS', 'Sales Cost Center', 'SLS'], ['CC-OPS', 'Operations Cost Center', 'OPS'],
];

export const LEAVE_TYPES: Array<[string, string, boolean, number | null]> = [
  ['Annual Leave', 'AL', false, null], ['Sick Leave', 'SL', false, null], ['Casual Leave', 'CL', false, null],
  ['Maternity Leave', 'ML', false, null], ['Duty Leave', 'DL', false, null], ['Short Leave', 'STL', true, 120],
];

// staffNo, full name, initials, title (1 Mr, 2 Mrs, 3 Miss), dob, gender (1 M, 2 F), email, joined, org unit, basis (1 perm, 2 contract),
// department, designation code, grade letter, basic salary
export type SeedEmployee = [number, string, string, number, string, number, string, string, string, number, string, string, string, number];
export const EMPLOYEES: SeedEmployee[] = [
  [1, 'Saman Perera', 'S. Perera', 1, '1975-03-15', 1, 'saman.perera@altusvera.lk', '2015-01-05', 'HO', 1, 'Administration', 'CEO', 'A', 350000],
  [2, 'Nimal Silva', 'N. Silva', 1, '1978-07-22', 1, 'nimal.silva@altusvera.lk', '2015-02-01', 'IT', 1, 'Software Development', 'CTO', 'A', 300000],
  [3, 'Kamani Fernando', 'K. Fernando', 2, '1980-11-08', 2, 'kamani.fernando@altusvera.lk', '2015-03-01', 'FIN', 1, 'Accounts', 'CFO', 'A', 320000],
  [4, 'Dilani Jayasinghe', 'D. Jayasinghe', 3, '1983-05-19', 2, 'dilani.j@altusvera.lk', '2016-04-01', 'HR', 1, 'Human Resources', 'HRM', 'B', 180000],
  [5, 'Ruwan Bandara', 'R. Bandara', 1, '1988-02-14', 1, 'ruwan.bandara@altusvera.lk', '2017-06-01', 'IT', 1, 'Software Development', 'SSE', 'B', 200000],
  [6, 'Priya Wickramasinghe', 'P. Wickramasinghe', 3, '1990-09-03', 2, 'priya.w@altusvera.lk', '2018-01-15', 'IT', 1, 'Software Development', 'SSE', 'B', 195000],
  [7, 'Kasun Rathnayake', 'K. Rathnayake', 1, '1991-04-27', 1, 'kasun.r@altusvera.lk', '2019-03-01', 'IT', 1, 'Infrastructure', 'DOE', 'C', 150000],
  [8, 'Hasini Perera', 'H. Perera', 3, '1996-08-12', 2, 'hasini.p@altusvera.lk', '2022-07-04', 'IT', 1, 'Software Development', 'JSE', 'D', 95000],
  [9, 'Dinesh Madusanka', 'D. Madusanka', 1, '1997-01-30', 1, 'dinesh.m@altusvera.lk', '2022-09-01', 'IT', 2, 'Software Development', 'JSE', 'D', 90000],
  [10, 'Lasith Gunawardena', 'L. Gunawardena', 1, '1989-06-18', 1, 'lasith.g@altusvera.lk', '2018-08-01', 'IT', 1, 'Infrastructure', 'SYS', 'C', 155000],
  [11, 'Nadeeka Kumari', 'N. Kumari', 2, '1985-12-05', 2, 'nadeeka.k@altusvera.lk', '2016-09-01', 'FIN', 1, 'Accounts', 'ACEX', 'B', 175000],
  [12, 'Chanaka Dissanayake', 'C. Dissanayake', 1, '1992-03-22', 1, 'chanaka.d@altusvera.lk', '2020-02-01', 'FIN', 1, 'Accounts', 'ACO', 'C', 120000],
  [13, 'Sanduni Ratnasiri', 'S. Ratnasiri', 3, '1993-07-11', 2, 'sanduni.r@altusvera.lk', '2020-05-15', 'HR', 1, 'Human Resources', 'HRO', 'C', 115000],
  [14, 'Thilina Abeywickrama', 'T. Abeywickrama', 1, '1987-10-09', 1, 'thilina.a@altusvera.lk', '2017-11-01', 'SLS', 1, 'Sales', 'SEX', 'B', 185000],
  [15, 'Iresha Liyanage', 'I. Liyanage', 3, '1994-04-16', 2, 'iresha.l@altusvera.lk', '2021-01-04', 'SLS', 1, 'Sales', 'SOF', 'D', 95000],
  [16, 'Buddhika Samarakoon', 'B. Samarakoon', 1, '1995-03-28', 1, 'buddhika.s@altusvera.lk', '2021-06-01', 'SLS', 1, 'Sales', 'SOF', 'D', 90000],
  [17, 'Manel Wijesinghe', 'M. Wijesinghe', 2, '1986-08-24', 2, 'manel.w@altusvera.lk', '2016-07-01', 'OPS', 1, 'Administration', 'ADM', 'C', 125000],
  [18, 'Suresh Rodrigo', 'S. Rodrigo', 1, '1990-02-07', 1, 'suresh.r@altusvera.lk', '2019-10-01', 'OPS', 1, 'Procurement', 'PRO', 'C', 130000],
  [19, 'Sachini Herath', 'S. Herath', 3, '1998-05-20', 2, 'sachini.h@altusvera.lk', '2023-03-06', 'IT', 2, 'Software Development', 'JSE', 'E', 75000],
  [20, 'Amara Bandara', 'A. Bandara', 3, '1991-11-15', 2, 'amara.b@altusvera.lk', '2020-08-03', 'HR', 1, 'Payroll', 'HRO', 'C', 118000],
];

export const BANKS = ['Commercial Bank', 'BOC', 'Sampath Bank', 'HNB', "People's Bank", 'NDB', 'DFCC', 'Seylan', 'NSB', 'Pan Asia'];

// employee index, leave code, month, day, days
export const LEAVES: Array<[number, string, number, number, number]> = [
  [0, 'AL', 1, 10, 1], [1, 'SL', 2, 5, 1], [2, 'CL', 2, 14, 1], [3, 'AL', 3, 3, 2], [4, 'SL', 3, 18, 1],
  [5, 'AL', 4, 7, 3], [6, 'CL', 4, 22, 1], [7, 'SL', 5, 6, 1], [8, 'AL', 5, 20, 1], [9, 'CL', 6, 3, 1],
];

export const ROLES = ['Admin', 'HR', 'Manager', 'Employee'];
