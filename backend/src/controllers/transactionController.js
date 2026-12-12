import { getUserById } from '../services/userService.js';
// HTTP adapter for transaction CRUD. Business rules and ownership checks live
// in transactionService; controllers only forward authenticated request data.
import * as service from '../services/transactionService.js';

// The user ID comes from the verified JWT, never from an untrusted request body.
export async function create(req, res) {
  const transaction = await service.createTransaction(req.user.id, req.body);
  res.status(201).json({ data: transaction, meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}

// GET /transactions: query parameters were validated by route middleware.
// The service applies them only after restricting rows to req.user.id.
export async function list(req, res) {
  const transactions = await service.listTransactions(req.user.id, req.query);
  res.json({ data: transactions, meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}

// GET /transactions/:id: foreign and missing IDs both resolve to 404.
export async function get(req, res) {
  const transaction = await service.getTransaction(req.user.id, req.params.id);
  res.json({ data: transaction, meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}

// PATCH /transactions/:id: validatePatch has checked the partial payload.
// The service rechecks ownership while performing the write.
export async function patch(req, res) {
  const transaction = await service.patchTransaction(
    req.user.id,
    req.params.id,
    req.body
  );

  res.json({ data: transaction, meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}

// DELETE /transactions/:id: successful deletion returns no response body.
export async function remove(req, res) {
  await service.deleteTransaction(req.user.id, req.params.id);
  res.status(204).end();
}
