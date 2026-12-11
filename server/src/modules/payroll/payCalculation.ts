import type { LabourRule } from '../../lib/labourAct.js';

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface PayEmployee {
  basicSalary: number;
  payAsDailyWage: boolean;
  dailyWage: number | null;
  payOT: boolean;
  holidayOT: boolean;
  customOTRate: boolean;
  otRate1: number | null;
  otRate2: number | null;
}

export interface OTDay {
  date: string; // yyyy-mm-dd
  hours: number;
}

export interface Earnings {
  /** Salary for the period: monthly basic, or daily wage × days payable. */
  basicEarnings: number;
  noPayDeduction: number;
  normalOTHours: number;
  holidayOTHours: number;
  overtimePay: number;
  hourlyRate: number;
}

/** Monday of the ISO week containing the date, used to apply the weekly OT cap. */
const weekKey = (date: string): string => {
  const d = new Date(`${date}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
};

/**
 * Earnings for one employee and month under their Labour Act rule profile:
 * - Shop and Office (monthly): hourly rate = basic ÷ monthly hour divisor (240), no-pay = basic ÷ divisor × days.
 * - Wages Board (daily wage): basic = daily wage × (standard days − no-pay days), hourly rate = daily wage ÷ normal hours.
 * Approved OT is paid at the Act's OT multiplier (holiday OT at the holiday multiplier), capped per week
 * when the Act sets a weekly maximum. An employee's custom OT rates replace the multipliers.
 */
export function calculateEarnings(e: PayEmployee, rule: LabourRule, noPayDays: number, otDays: OTDay[], holidays: Set<string>): Earnings {
  const daily = rule.payAsDailyWage || e.payAsDailyWage;
  let basicEarnings: number;
  let noPayDeduction: number;
  let hourlyRate: number;
  if (daily && e.dailyWage) {
    const days = Math.max(0, rule.noPayDayDivisor - noPayDays);
    basicEarnings = round2(e.dailyWage * days);
    noPayDeduction = 0;
    hourlyRate = e.dailyWage / rule.normalHoursPerDay;
  } else {
    basicEarnings = round2(e.basicSalary);
    noPayDeduction = round2((e.basicSalary / rule.noPayDayDivisor) * noPayDays);
    hourlyRate = e.basicSalary / rule.monthlyHourDivisor;
  }

  let normalOTHours = 0;
  let holidayOTHours = 0;
  if (e.payOT) {
    const usedByWeek = new Map<string, number>();
    for (const d of [...otDays].sort((a, b) => a.date.localeCompare(b.date))) {
      let hours = Math.max(0, d.hours);
      if (rule.maxOTHoursPerWeek !== null) {
        const used = usedByWeek.get(weekKey(d.date)) ?? 0;
        hours = Math.min(hours, Math.max(0, rule.maxOTHoursPerWeek - used));
        usedByWeek.set(weekKey(d.date), used + hours);
      }
      if (holidays.has(d.date) && e.holidayOT) holidayOTHours += hours;
      else normalOTHours += hours;
    }
  }
  const otMultiplier = e.customOTRate && e.otRate1 ? e.otRate1 : rule.otMultiplier;
  const holidayMultiplier = e.customOTRate && e.otRate2 ? e.otRate2 : rule.holidayMultiplier;
  const overtimePay = round2(hourlyRate * (normalOTHours * otMultiplier + holidayOTHours * holidayMultiplier));

  return { basicEarnings, noPayDeduction, normalOTHours, holidayOTHours, overtimePay, hourlyRate: round2(hourlyRate) };
}
