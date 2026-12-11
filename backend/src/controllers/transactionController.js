import * as service from '../services/transactionService.js';
import { AppError } from '../utils/errors.js';

export async function create(req, res) {
  res.status(201).json({ data: await service.createTransaction(req.user.id, req.body) });
}
export async function list(req, res) {
  res.json({ data: await service.listTransactions(req.user.id, req.query) });
}
export async function get(req, res) {
  res.json({ data: await service.getTransaction(req.user.id, req.params.id) });
}
export async function patch(req, res) {
  const allowed = ['type', 'amount', 'category', 'date', 'note'];
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      !Object.keys(req.body).length || Object.keys(req.body).some(key => !allowed.includes(key))) {
    throw new AppError('Provide valid fields to update', 400);
  }
  res.json({ data: await service.patchTransaction(req.user.id, req.params.id, req.body) });
}
export async function remove(req, res) {
  await service.deleteTransaction(req.user.id, req.params.id);
  res.status(204).end();
}
