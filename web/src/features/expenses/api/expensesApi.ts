import { apiClient } from '@/services/api/client';

export interface ExpenseTypeDto { id: number; name: string }
export interface ExpenseCategoryDto { id: number; name: string }
export interface ExpenseItemDto { id: number; name: string; categoryId: number | null; categoryName: string | null; rate: number | null; unit: string | null }

export interface ExpenseClaimLineDto {
  id: number;
  expenseItemId: number | null;
  expenseItemName: string | null;
  description: string;
  quantity: number;
  unitRate: number;
  amount: number;
  receiptNo: string | null;
}

export interface ExpenseClaimDto {
  id: number;
  employeeId: number;
  employeeName: string;
  employeeNo: string;
  claimDate: string;
  expenseTypeId: number | null;
  expenseTypeName: string | null;
  description: string | null;
  totalAmount: number;
  status: string;
  submittedAt: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  rejectionReason: string | null;
  lines: ExpenseClaimLineDto[];
}

// Expense Types
export const getExpenseTypes = () => apiClient.get<ExpenseTypeDto[]>('/expenses/types').then(r => r.data);
export const createExpenseType = (data: object) => apiClient.post('/expenses/types', data).then(r => r.data);
export const updateExpenseType = (id: number, data: object) => apiClient.put(`/expenses/types/${id}`, data);
export const deleteExpenseType = (id: number) => apiClient.delete(`/expenses/types/${id}`);

// Expense Categories
export const getExpenseCategories = () => apiClient.get<ExpenseCategoryDto[]>('/expenses/categories').then(r => r.data);
export const createExpenseCategory = (data: object) => apiClient.post('/expenses/categories', data).then(r => r.data);
export const updateExpenseCategory = (id: number, data: object) => apiClient.put(`/expenses/categories/${id}`, data);
export const deleteExpenseCategory = (id: number) => apiClient.delete(`/expenses/categories/${id}`);

// Expense Items
export const getExpenseItems = () => apiClient.get<ExpenseItemDto[]>('/expenses/items').then(r => r.data);
export const createExpenseItem = (data: object) => apiClient.post('/expenses/items', data).then(r => r.data);
export const updateExpenseItem = (id: number, data: object) => apiClient.put(`/expenses/items/${id}`, data);
export const deleteExpenseItem = (id: number) => apiClient.delete(`/expenses/items/${id}`);

// Expense Claims
export const getExpenseClaims = (params?: { status?: string; employeeId?: number }) =>
  apiClient.get<ExpenseClaimDto[]>('/expenses/claims', { params }).then(r => r.data);
export const getExpenseClaimById = (id: number) =>
  apiClient.get<ExpenseClaimDto>(`/expenses/claims/${id}`).then(r => r.data);
export const createExpenseClaim = (data: object) =>
  apiClient.post<{ id: number }>('/expenses/claims', data).then(r => r.data.id);
export const updateExpenseClaim = (id: number, data: object) =>
  apiClient.put(`/expenses/claims/${id}`, data);
export const submitExpenseClaim = (id: number) =>
  apiClient.post(`/expenses/claims/${id}/submit`);
export const approveExpenseClaim = (id: number) =>
  apiClient.post(`/expenses/claims/${id}/approve`);
export const rejectExpenseClaim = (id: number, reason: string) =>
  apiClient.post(`/expenses/claims/${id}/reject`, { reason });
export const deleteExpenseClaim = (id: number) =>
  apiClient.delete(`/expenses/claims/${id}`);
