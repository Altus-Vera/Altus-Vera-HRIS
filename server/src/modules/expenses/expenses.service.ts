import { db } from '../../db/knex.js';
import { BusinessRuleError, NotFoundError } from '../../lib/errors.js';
import { parse } from '../../lib/http.js';
import { ClaimStatus } from './expenses.resources.js';
import { rejectSchema } from './expenses.schemas.js';

type Status = (typeof ClaimStatus)[keyof typeof ClaimStatus];

async function move(id: number, allowed: Status[], changes: Record<string, unknown>, by: string, verb: string) {
  const row = await db('ExpenseClaims').where({ Id: id, IsDeleted: false }).first('Status');
  if (!row) throw new NotFoundError('ExpenseClaim', id);
  if (!allowed.includes(row.Status)) throw new BusinessRuleError(`Only ${allowed.join(' or ').toLowerCase()} claims can be ${verb}.`);
  await db('ExpenseClaims').where({ Id: id }).update({ ...changes, UpdatedAt: new Date(), UpdatedBy: by });
}

export const expenseClaimWorkflow = {
  submit: (id: number, by: string) =>
    move(id, [ClaimStatus.Draft, ClaimStatus.Rejected], { Status: ClaimStatus.Submitted, SubmittedAt: new Date(), RejectionReason: null }, by, 'submitted'),
  approve: (id: number, by: string) =>
    move(id, [ClaimStatus.Submitted], { Status: ClaimStatus.Approved, ApprovedAt: new Date(), ApprovedBy: by }, by, 'approved'),
  reject: (id: number, body: unknown, by: string) =>
    move(id, [ClaimStatus.Submitted], { Status: ClaimStatus.Rejected, RejectionReason: parse(rejectSchema, body).reason }, by, 'rejected'),
};
