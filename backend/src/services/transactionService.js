import { randomUUID } from 'node:crypto';
import { transactionModel } from '../models/transactionModel.js';
import { AppError } from '../utils/errors.js';

// Older records without a userId are deliberately hidden. Ownership cannot
// safely be inferred for transactions created before authenticated sessions.
function belongsToUser(transaction, userId) {
  return transaction.userId === userId;
}

// Filters are optional and combined with AND. Dates use ISO YYYY-MM-DD,
// so lexical comparisons preserve chronological ordering for valid values.
// Category matching is case-insensitive without changing stored labels.
function matchesFilters(transaction, filters) {
  const category = filters.category?.trim().toLowerCase();

  return (
    (!filters.type || transaction.type === filters.type) &&
    (!category || transaction.category.toLowerCase() === category) &&
    (!filters.month || transaction.date.startsWith(filters.month)) &&
    (!filters.from || transaction.date >= filters.from) &&
    (!filters.to || transaction.date <= filters.to)
  );
}

// Resolve an ID only within the caller's rows. Never reveal whether a
// matching record exists for another user (avoid an ownership oracle).
function findOwnedTransaction(rows, userId, id) {
  const transaction = rows.find(
    (row) => row.id === id && belongsToUser(row, userId)
  );

  // Return the same 404 for unknown IDs and IDs owned by somebody else.
  if (!transaction) {
    throw new AppError('Transaction not found', 404);
  }

  return transaction;
}

// Create inside the model's serialized update operation so concurrent
// requests cannot overwrite each other's writes in the JSON store.
export async function createTransaction(userId, input) {
  return transactionModel.update((rows) => {
    // Whitelist data fields; never accept id, userId or createdAt from clients.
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

// Scope records before applying filters. This same function is reused by
// summary endpoints to keep all report data isolated per authenticated user.
export async function listTransactions(userId, filters = {}) {
  const rows = await transactionModel.list();

  return rows.filter(
    (transaction) =>
      belongsToUser(transaction, userId) &&
      matchesFilters(transaction, filters)
  );
}

// Read access uses exactly the same ownership rule as update/delete.
export async function getTransaction(userId, id) {
  const rows = await transactionModel.list();
  return findOwnedTransaction(rows, userId, id);
}

// Apply only validated, client-editable fields. Ownership must be checked
// again within the update callback, not just by HTTP validation middleware.
export async function patchTransaction(userId, id, changes) {
  return transactionModel.update((rows) => {
    // Repeat the ownership check inside the write lock to prevent cross-user
    // modifications even when a request was validated earlier.
    const transaction = findOwnedTransaction(rows, userId, id);

    Object.assign(transaction, changes);
    return transaction;
  });
}

// Delete by both transaction ID and owner ID; a foreign ID is a 404.
export async function deleteTransaction(userId, id) {
  return transactionModel.update((rows) => {
    const index = rows.findIndex(
      (row) => row.id === id && belongsToUser(row, userId)
    );

    if (index === -1) {
      throw new AppError('Transaction not found', 404);
    }

    rows.splice(index, 1);
  });
}
