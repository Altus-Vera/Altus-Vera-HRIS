import { apiClient } from '@/services/api/client';

export interface ExpenseTypeDto { id: number; name: string }
export interface ExpenseCategoryDto { id: number; name: string }
export interface ExpenseItemDto { id: number; name: string; categoryId: number | null; categoryName: string | null }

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
