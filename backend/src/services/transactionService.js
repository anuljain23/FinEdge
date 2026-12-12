import { randomUUID } from 'node:crypto';
import { transactionModel } from '../models/transactionModel.js';
import { AppError } from '../utils/errors.js';

// A missing or another user's transaction must produce the same 404 response.
function notFound() {
  return new AppError('Transaction not found', 404);
}

export async function createTransaction(userId, input) {
  return transactionModel.update(rows => {
    // Ownership comes from the authenticated user, not the incoming payload.
    const transaction = {
      id: randomUUID(),
      userId,
      type: input.type,
      amount: input.amount,
      category: input.category.trim(),
      date: input.date,
      note: input.note ?? '',
      createdAt: new Date().toISOString()
    };

    rows.push(transaction);
    return transaction;
  });
}

export async function listTransactions(userId, filters = {}) {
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

export async function getTransaction(userId, id) {
  const rows = await transactionModel.list();
  const transaction = rows.find(row => row.id === id && row.userId === userId);

  if (!transaction) {
    throw notFound();
  }

  return transaction;
}

export async function patchTransaction(userId, id, changes) {
  return transactionModel.update(rows => {
    // Find and update within one serialized file-store operation.
    const transaction = rows.find(row => row.id === id && row.userId === userId);

    if (!transaction) {
      throw notFound();
    }

    Object.assign(transaction, changes);

    if (Object.hasOwn(changes, 'category')) {
      transaction.category = changes.category.trim();
    }

    return transaction;
  });
}

export async function deleteTransaction(userId, id) {
  return transactionModel.update(rows => {
    const index = rows.findIndex(row => row.id === id && row.userId === userId);

    if (index < 0) {
      throw notFound();
    }

    rows.splice(index, 1);
  });
}
