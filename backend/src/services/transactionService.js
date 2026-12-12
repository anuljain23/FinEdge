import { randomUUID } from 'node:crypto';
import { transactionModel } from '../models/transactionModel.js';
import { AppError } from '../utils/errors.js';
export async function createTransaction(input) {
  return transactionModel.update(rows => {
    const row = { id: randomUUID(), type: input.type, amount: input.amount, category: input.category.trim(), date: input.date,
      note: input.note || '', createdAt: new Date().toISOString() };
    rows.push(row); return row;
  });
}
export async function listTransactions(filters = {}) {
  const rows = await transactionModel.list();
  const category = filters.category?.trim().toLowerCase();
  return rows.filter(row => (!filters.type || row.type === filters.type) &&
    (!category || row.category.toLowerCase() === category) &&
    (!filters.month || row.date.startsWith(filters.month)) &&
    (!filters.from || row.date >= filters.from) &&
    (!filters.to || row.date <= filters.to));
}
export async function getTransaction(id) {
  const row = (await transactionModel.list()).find(row => row.id === id);
  if (!row) throw new AppError('Transaction not found', 404);
  return row;
}
export async function patchTransaction(id, changes) {
  return transactionModel.update(rows => {
    const row = rows.find(row => row.id === id);
    if (!row) throw new AppError('Transaction not found', 404);
    Object.assign(row, changes); return row;
  });
}
export async function deleteTransaction(id) {
  return transactionModel.update(rows => {
    const index = rows.findIndex(row => row.id === id);
    if (index < 0) throw new AppError('Transaction not found', 404);
    rows.splice(index, 1);
  });
}
