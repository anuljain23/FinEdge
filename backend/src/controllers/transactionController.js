import * as service from '../services/transactionService.js';

// The user ID comes from the verified JWT, never from an untrusted request body.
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
  const transaction = await service.patchTransaction(
    req.user.id,
    req.params.id,
    req.body
  );

  res.json({ data: transaction });
}

export async function remove(req, res) {
  await service.deleteTransaction(req.user.id, req.params.id);
  res.status(204).end();
}
