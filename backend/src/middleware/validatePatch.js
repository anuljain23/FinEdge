import { validateTransaction } from './validator.js';
import { getTransaction } from '../services/transactionService.js';
export async function validatePatch(req, res, next) {
  try {
    const old = await getTransaction(req.user.id, req.params.id);
    const original = req.body;
    if (!original || Array.isArray(original) || typeof original !== 'object' ||
        !Object.keys(original).length ||
        Object.keys(original).some(key => !['type', 'amount', 'category', 'date', 'note'].includes(key))) {
      return next(new (await import('../utils/errors.js')).AppError('Provide valid fields to update', 400));
    }
    req.body = { ...old, ...original };
    validateTransaction(req, res, error => { req.body = original; next(error); });
  } catch (error) { next(error); }
}
