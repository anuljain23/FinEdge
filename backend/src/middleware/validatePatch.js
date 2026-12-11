import { validateTransaction } from './validator.js';
import { getTransaction } from '../services/transactionService.js';
import { AppError } from '../utils/errors.js';

const editableFields = ['type', 'amount', 'category', 'date', 'note'];

export async function validatePatch(req, res, next) {
  try {
    // Check ownership before inspecting the existing transaction.
    // This intentionally returns 404 for another user's transaction.
    const existing = await getTransaction(req.user.id, req.params.id);
    const changes = req.body;

    const invalidBody =
      !changes ||
      typeof changes !== 'object' ||
      Array.isArray(changes) ||
      Object.keys(changes).length === 0 ||
      Object.keys(changes).some(field => !editableFields.includes(field));

    if (invalidBody) {
      throw new AppError('Provide valid fields to update', 400);
    }

    // PATCH may contain only one field. Merge with the stored record to
    // validate the complete transaction without changing req.body.
    const candidate = { ...existing, ...changes };
    validateTransaction({ body: candidate }, res, next);
  } catch (error) {
    next(error);
  }
}
