import {
  isValidTransactionData,
  transactionFields
} from './validator.js';
import { getTransaction } from '../services/transactionService.js';
import { AppError } from '../utils/errors.js';

export async function validatePatch(req, _res, next) {
  const changes = req.body;

  // Reject attempts to alter ownership, IDs, or server-generated timestamps.
  if (
    !changes ||
    typeof changes !== 'object' ||
    Array.isArray(changes) ||
    Object.keys(changes).length === 0 ||
    Object.keys(changes).some((field) => !transactionFields.includes(field))
  ) {
    return next(new AppError('Provide valid fields to update', 400));
  }

  try {
    // A PATCH can update only a subset; validate the combined record without
    // replacing req.body so the service writes only requested changes.
    const existing = await getTransaction(req.user.id, req.params.id);
    const updated = { ...existing, ...changes };

    if (!isValidTransactionData(updated)) {
      return next(new AppError('Invalid transaction fields', 400));
    }

    next();
  } catch (error) {
    next(error);
  }
}
