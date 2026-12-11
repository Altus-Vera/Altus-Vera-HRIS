import type { Knex } from 'knex';
import { live } from '../../db/repository.js';
import { proposeOT } from '../payroll/otCalculation.js';

/**
 * Attendance checks for a period, to catch errors and payroll leakage before payroll:
 * - missing punch: an In without an Out (or the reverse) on a day;
 * - very long day: more than 16 hours between first In and last Out;
 * - punched while on approved leave;
 * - approved OT above what the punches support (by the Labour Act OT calculation);
 * - possible buddy punching: two employees whose In punches on the same machine fall within
 *   60 seconds of each other on three or more days.
 */
export interface AttendanceAnomaly {
  code: 'missing-punch' | 'long-day' | 'punch-on-leave' | 'ot-exceeds-punches' | 'buddy-punching';
  severity: 'critical' | 'warning';
  employeeId: number;
  staffNo: string;
  name: string;
  date: string | null;
  message: string;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const LONG_DAY_HOURS = 16;
const BUDDY_SECONDS = 60;
const BUDDY_DAYS = 3;

export async function attendanceAnomalies(db: Knex, from: string, to: string): Promise<{ from: string; to: string; anomalies: AttendanceAnomaly[] }> {
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(new Date(`${to}T00:00:00Z`).getTime() + 86_400_000);
  const [logs, leaves, emps, approved] = await Promise.all([
    live(db, 'TimeLogs').where('LogDateTime', '>=', start).where('LogDateTime', '<', end).where('IsIgnored', false).whereNotNull('EmployeeId')
      .select('EmployeeId', 'LogDateTime', 'Direction', 'MachineNumber') as Promise<Array<{ EmployeeId: number; LogDateTime: Date; Direction: string; MachineNumber: number | null }>>,
    live(db, 'Leaves').where('Status', 2).where('Date', '>=', start).where('Date', '<', end).where('LeaveDays', '>=', 1)
      .select('EmployeeId', 'Date') as Promise<Array<{ EmployeeId: number; Date: Date }>>,
    live(db, 'Employees').select('Id', 'StaffNo', 'FullName') as Promise<Array<{ Id: number; StaffNo: number; FullName: string }>>,
    live(db, 'ApprovedOTHours').where('Date', '>=', start).where('Date', '<', end).select('EmployeeId', 'Date', 'MaxOTHours') as Promise<Array<{ EmployeeId: number; Date: Date; MaxOTHours: number }>>,
  ]);
  const who = new Map(emps.map((e) => [e.Id, e]));
  const out: AttendanceAnomaly[] = [];
  const add = (a: Omit<AttendanceAnomaly, 'staffNo' | 'name'>) => {
    const e = who.get(a.employeeId);
    out.push({ ...a, staffNo: String(e?.StaffNo ?? ''), name: e?.FullName ?? '' });
  };

  const days = new Map<string, { employeeId: number; date: string; inT?: Date; outT?: Date }>();
  for (const l of logs) {
    const t = new Date(l.LogDateTime);
    const key = `${l.EmployeeId}|${iso(t)}`;
    const g = days.get(key) ?? { employeeId: l.EmployeeId, date: iso(t) };
    const dir = String(l.Direction).toUpperCase();
    if (dir === 'IN' && (!g.inT || t < g.inT)) g.inT = t;
    if (dir === 'OUT' && (!g.outT || t > g.outT)) g.outT = t;
    days.set(key, g);
  }
  for (const g of days.values()) {
    if (!g.inT || !g.outT) {
      add({ code: 'missing-punch', severity: 'warning', employeeId: g.employeeId, date: g.date, message: g.inT ? 'Punched in but no punch out.' : 'Punched out but no punch in.' });
      continue;
    }
    const hours = (g.outT.getTime() - g.inT.getTime()) / 3_600_000;
    if (hours > LONG_DAY_HOURS) add({ code: 'long-day', severity: 'warning', employeeId: g.employeeId, date: g.date, message: `${hours.toFixed(1)} hours between first in and last out.` });
  }

  for (const l of leaves) {
    const d = iso(new Date(l.Date));
    if (days.has(`${l.EmployeeId}|${d}`)) add({ code: 'punch-on-leave', severity: 'critical', employeeId: l.EmployeeId, date: d, message: 'Punched in on a day of approved full-day leave.' });
  }

  // Approved OT compared with OT the punches support, month by month.
  const months = new Set(approved.map((a) => iso(new Date(a.Date)).slice(0, 7)));
  for (const m of months) {
    const proposals = await proposeOT(db, Number(m.slice(0, 4)), Number(m.slice(5, 7)));
    const supported = new Map(proposals.map((p) => [`${p.employeeId}|${p.date}`, p.otHours]));
    for (const a of approved.filter((x) => iso(new Date(x.Date)).startsWith(m))) {
      const d = iso(new Date(a.Date));
      const can = supported.get(`${a.EmployeeId}|${d}`) ?? 0;
      if (Number(a.MaxOTHours) > can + 0.5) {
        add({ code: 'ot-exceeds-punches', severity: 'critical', employeeId: a.EmployeeId, date: d, message: `${Number(a.MaxOTHours)} OT hours approved, but the punches support ${can}.` });
      }
    }
  }

  // Pairs punching in on the same machine within 60 seconds, on 3+ days.
  const ins = logs.filter((l) => String(l.Direction).toUpperCase() === 'IN').sort((a, b) => +new Date(a.LogDateTime) - +new Date(b.LogDateTime));
  const pairs = new Map<string, Set<string>>();
  for (let i = 0; i < ins.length; i++) {
    for (let j = i + 1; j < ins.length; j++) {
      const dt = (+new Date(ins[j].LogDateTime) - +new Date(ins[i].LogDateTime)) / 1000;
      if (dt > BUDDY_SECONDS) break;
      if (ins[i].EmployeeId === ins[j].EmployeeId || (ins[i].MachineNumber ?? 0) !== (ins[j].MachineNumber ?? 0)) continue;
      const [a, b] = [ins[i].EmployeeId, ins[j].EmployeeId].sort((x, y) => x - y);
      const key = `${a}|${b}`;
      (pairs.get(key) ?? pairs.set(key, new Set()).get(key)!).add(iso(new Date(ins[i].LogDateTime)));
    }
  }
  for (const [key, dates] of pairs) {
    if (dates.size < BUDDY_DAYS) continue;
    const [a, b] = key.split('|').map(Number);
    const other = who.get(b);
    add({ code: 'buddy-punching', severity: 'warning', employeeId: a, date: null,
      message: `Punched in within ${BUDDY_SECONDS} seconds of ${other?.FullName ?? 'another employee'} (${other?.StaffNo ?? ''}) on the same machine on ${dates.size} days. Check for proxy punching.` });
  }

  out.sort((x, y) => (x.severity === y.severity ? (x.date ?? '').localeCompare(y.date ?? '') : x.severity === 'critical' ? -1 : 1));
  return { from, to, anomalies: out };
}
