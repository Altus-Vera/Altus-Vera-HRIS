# Labour Act rules (Shop and Office / Wages Board)

Every company follows one Labour Act: the **Shop and Office Employees Act** or a **Wages Board ordinance**.
Employees follow the Act of their company, and attendance overtime, payroll and leave use that Act's rule profile.

## How it flows

1. **Organization → Org Units**: tick *Company* and choose the *Labour Act* (and optionally a *Rule Profile*,
   e.g. a specific wages board trade). Units below a company inherit its Act.
2. **Employees**: the *Labour Act* field on the employee form is read-only. It is set from the company when an
   employee is created, edited, moved or imported, and every employee is updated when a company's Act changes.
3. **Organization → Configuration → Labour Act Rules**: one profile per Act or wages board trade. A company
   without a chosen profile uses the general profile of its Act.
4. **Payroll → salary batch** (per employee, from their profile):
   - Monthly pay: basic salary; hourly rate = basic ÷ *hourly rate divisor* (240 by default); no-pay = basic ÷
     *days per month* × no-pay days.
   - Daily wage (profile or employee set to pay as daily wage): daily wage × (*days per month* − no-pay days);
     hourly rate = daily wage ÷ *normal hours per day*.
   - Overtime: approved OT hours × hourly rate × *OT rate*; on company holidays (employee has holiday OT)
     × *holiday OT rate*. Hours above *max OT hours per week* are not paid. Custom OT rates on the employee
     replace the profile's rates.
   - EPF 8 % / 12 % and ETF 3 % on basic less no-pay plus allowances marked *Consider for EPF*; OT is excluded.
   - A pay-group batch includes only that pay group's employees.
5. **Attendance → Leave Entitlements → Generate from Labour Act**: creates or updates annual, casual and sick
   leave for the year from each employee's profile. Employees who joined during the year get a pro-rata share
   by remaining months (rounded to half days) when the profile asks for it. Running it again updates the same rows.

## Default profiles

| Rule | Shop and Office Employees Act | Wages Board (general) |
|------|-------------------------------|-----------------------|
| Pay basis | Monthly | Daily wage |
| Normal hours | 8 / day, 45 / week | 8 / day, 48 / week |
| Hourly rate divisor | 240 | 200 |
| Days per month (no-pay / daily wage) | 30 | 25 |
| OT rate / holiday OT rate | × 1.5 / × 1.5 | × 1.5 / × 1.5 |
| Max OT hours per week | 12 | none |
| Annual / casual / sick leave | 14 / 7 / 0 | 14 / 7 / 0 |

These are starting values: HR must confirm them, and set each wages board trade's rates from the applicable
wages board decision, before running payroll.

## Data

- `OrgUnits.LabourAct` (1 = Shop and Office, 2 = Wages Board) and `OrgUnits.LabourActRuleId`.
- `LabourActRules` table (migration `20261211000000_labour_act_rules`).
- `Employees.SalaryMethod` holds the employee's Act and is kept in step with the company.
