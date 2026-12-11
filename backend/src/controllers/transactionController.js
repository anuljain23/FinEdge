import * as service from '../services/transactionService.js';
import { AppError } from '../utils/errors.js';

// Controllers obtain the user ID from the verified JWT, never from request input.
export async function create(req, res) {
  const transaction = await service.createTransaction(req.user.id, req.body);

  res.status(201).json({ data: transaction });
}

export async function list(req, res) {
  const transactions = await service.listTransactions(req.user.id, req.query);

  res.json({ data: transactions });
}

export async function get(req, res) {
  const transaction = await service.getTransaction(req.user.id, req.params.id);

  res.json({ data: transaction });
}

export async function patch(req, res) {
  // The PATCH validator already checks these fields. Keep this guard as a
  // controller-level safeguard so ownership and immutable fields cannot change.
  const allowedFields = ['type', 'amount', 'category', 'date', 'note'];
  const changes = req.body;

  const invalidBody =
    !changes ||
    typeof changes !== 'object' ||
    Array.isArray(changes) ||
    Object.keys(changes).length === 0 ||
    Object.keys(changes).some(field => !allowedFields.includes(field));

  if (invalidBody) {
    throw new AppError('Provide valid fields to update', 400);
  }

  const transaction = await service.patchTransaction(
    req.user.id,
    req.params.id,
    changes
  );

  res.json({ data: transaction });
}

export async function remove(req, res) {
  await service.deleteTransaction(req.user.id, req.params.id);

  res.status(204).end();
}
