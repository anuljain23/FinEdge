import * as service from '../services/transactionService.js';
import { AppError } from '../utils/errors.js';
export async function create(req, res) { res.status(201).json({ data: await service.createTransaction(req.body) }); }
export async function list(req, res) { res.json({ data: await service.listTransactions(req.query) }); }
export async function get(req, res) { res.json({ data: await service.getTransaction(req.params.id) }); }
export async function patch(req, res) {
  const allowed = ['type', 'amount', 'category', 'date', 'note'];
  if (!Object.keys(req.body).length || Object.keys(req.body).some(key => !allowed.includes(key)))
    throw new AppError('Provide valid fields to update', 400);
  
  // Reuse validation via a shared pure function in a future refinement; route applies it below.
  res.json({ data: await service.patchTransaction(req.params.id, req.body) });
}
export async function remove(req, res) { await service.deleteTransaction(req.params.id); res.status(204).end(); }
