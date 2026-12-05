import type { z } from 'zod';
import { leftJoinLive, type Row } from '../../db/repository.js';
import { kids, type ResourceDef } from '../../lib/crud.js';
import { BusinessRuleError } from '../../lib/errors.js';
import { fmtDate, fmtDateTime, parseDateOnly } from '../../lib/format.js';
import { intQuery, strQuery } from '../../lib/http.js';
import { employeeDto, nameOnly, withEmployee } from '../../lib/joins.js';
import * as s from './expenses.schemas.js';

export const ClaimStatus = { Draft: 'Draft', Submitted: 'Submitted', Approved: 'Approved', Rejected: 'Rejected' } as const;
const round2 = (n: number) => Math.round(n * 100) / 100;
type ClaimIn = z.infer<typeof s.claimSchema>;

export const types: ResourceDef<z.infer<typeof s.nameSchema>> = nameOnly('ExpenseType', 'ExpenseTypes', s.nameSchema);
export const categories: ResourceDef<z.infer<typeof s.nameSchema>> = nameOnly('ExpenseCategory', 'ExpenseCategories', s.nameSchema);

export const items: ResourceDef<z.infer<typeof s.itemSchema>> = {
  entity: 'ExpenseItem',
  table: 'ExpenseItems',
  schema: s.itemSchema,
  select: (q, a) => leftJoinLive(q, 'ExpenseCategories', 'c', `${a}.CategoryId`).select(`${a}.*`, 'c.Name as CategoryName'),
  toRow: (i) => ({ Name: i.name, CategoryId: i.categoryId ?? null, Rate: i.rate ?? null, Unit: i.unit ?? null }),
  toDto: (r: Row) => ({
    id: r.Id, name: r.Name, categoryId: r.CategoryId, categoryName: r.CategoryName ?? null,
    rate: r.Rate === null || r.Rate === undefined ? null : Number(r.Rate), unit: r.Unit,
  }),
};

const lineAmount = (l: ClaimIn['lines'][number]) => round2(l.quantity * l.unitRate);

export const claims: ResourceDef<ClaimIn> = {
  entity: 'ExpenseClaim',
  table: 'ExpenseClaims',
  schema: s.claimSchema,
  getById: true,
  created: 'object',
  select: (q, a) => leftJoinLive(withEmployee(q, a), 'ExpenseTypes', 'et', `${a}.ExpenseTypeId`).select(`${a}.*`, 'et.Name as ExpenseTypeName'),
  filter: (q, req, a) => {
    const status = strQuery(req, 'status');
    const employeeId = intQuery(req, 'employeeId');
    if (status) q.where(`${a}.Status`, status);
    if (employeeId) q.where(`${a}.EmployeeId`, employeeId);
  },
  orderBy: [['t.ClaimDate', 'desc'], ['t.Id', 'desc']],
  /** Only draft or rejected claims can be edited; editing returns the claim to draft. */
  beforeWrite: async (_i, { id, db }) => {
    if (!id) return;
    const row = await db('ExpenseClaims').where({ Id: id, IsDeleted: false }).first('Status');
    if (row && row.Status !== ClaimStatus.Draft && row.Status !== ClaimStatus.Rejected) {
      throw new BusinessRuleError(`A ${String(row.Status).toLowerCase()} claim cannot be edited.`);
    }
  },
  toRow: (i) => ({
    EmployeeId: i.employeeId, ClaimDate: parseDateOnly(i.claimDate), ExpenseTypeId: i.expenseTypeId ?? null, Description: i.description ?? null,
    TotalAmount: round2(i.lines.reduce((sum, l) => sum + lineAmount(l), 0)), Status: ClaimStatus.Draft,
    SubmittedAt: null, ApprovedAt: null, ApprovedBy: null, RejectionReason: null,
  }),
  children: [{
    key: 'lines', table: 'ExpenseClaimLines', parentColumn: 'ExpenseClaimId',
    select: (q) => leftJoinLive(q, 'ExpenseItems', 'ei', 'c.ExpenseItemId').select('c.*', 'ei.Name as ExpenseItemName'),
    rows: (i) => i.lines.map((l) => ({
      ExpenseItemId: l.expenseItemId ?? null, Description: l.description, Quantity: l.quantity, UnitRate: l.unitRate,
      Amount: lineAmount(l), ReceiptNo: l.receiptNo ?? null,
    })),
    toDto: (c) => ({
      id: c.Id, expenseItemId: c.ExpenseItemId, expenseItemName: c.ExpenseItemName ?? null, description: c.Description,
      quantity: Number(c.Quantity), unitRate: Number(c.UnitRate), amount: Number(c.Amount), receiptNo: c.ReceiptNo,
    }),
  }],
  toDto: (r: Row) => ({
    id: r.Id, ...employeeDto(r), claimDate: fmtDate(r.ClaimDate as Date), expenseTypeId: r.ExpenseTypeId, expenseTypeName: r.ExpenseTypeName ?? null,
    description: r.Description, totalAmount: Number(r.TotalAmount), status: r.Status, submittedAt: fmtDateTime(r.SubmittedAt as Date),
    approvedAt: fmtDateTime(r.ApprovedAt as Date), approvedBy: r.ApprovedBy, rejectionReason: r.RejectionReason, lines: kids(r, 'lines'),
  }),
};
