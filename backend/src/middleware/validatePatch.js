import { validateTransaction } from './validator.js';
import { getTransaction } from '../services/transactionService.js';
import { AppError } from '../utils/errors.js';

export async function validatePatch(req, res, next) {
  try {
    // Verify ownership before reading any transaction fields.
    const old = await getTransaction(req.user.id, req.params.id);
    const changes = req.body;
    const allowed = ['type', 'amount', 'category', 'date', 'note'];
    if (!changes || typeof changes !== 'object' || Array.isArray(changes) ||
        !Object.keys(changes).length || Object.keys(changes).some(key => !allowed.includes(key))) {
      throw new AppError('Provide valid fields to update', 400);
    }
    const merged = { ...old, ...changes };
    validateTransaction({ body: merged }, res, next);
  } catch (error) {
    next(error);
  }
}
