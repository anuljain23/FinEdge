import { validateTransaction } from './validator.js';
import { getTransaction } from '../services/transactionService.js';
export async function validatePatch(req, res, next) {
  try {
    const old = await getTransaction(req.params.id);
    const original = req.body;
    req.body = { ...old, ...original };
    validateTransaction(req, res, (error) => { req.body = original; next(error); });
  } catch (error) { next(error); }
}
