import type { Row } from '../../db/repository.js';
import { fmtDmy } from '../../lib/format.js';

export interface DailyPunch {
  staffNo: number;
  name: string;
  date: string; // dd/MM/yyyy
  dayKey: string; // yyyy-MM-dd
  inTime?: Date;
  outTime?: Date;
}

/** Groups punches by employee and day: first "In" and last "Out" of each day. */
export function dailyPunches(logs: Row[]): DailyPunch[] {
  const map = new Map<string, DailyPunch>();
  for (const l of logs) {
    const t = new Date(l.LogDateTime as Date);
    const dir = String(l.Direction ?? '').toUpperCase();
    const dayKey = t.toISOString().slice(0, 10);
    const key = `${l.StaffNo}|${l.NameWithInitials}|${dayKey}`;
    let g = map.get(key);
    if (!g) {
      g = { staffNo: l.StaffNo as number, name: l.NameWithInitials as string, date: fmtDmy(t), dayKey };
      map.set(key, g);
    }
    if (dir === 'IN' && (!g.inTime || t < g.inTime)) g.inTime = t;
    if (dir === 'OUT' && (!g.outTime || t > g.outTime)) g.outTime = t;
  }
  return [...map.values()].sort((a, b) => a.staffNo - b.staffNo || a.date.localeCompare(b.date));
}

export const hhmm = (d?: Date): string =>
  d ? `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}` : '-';
