import { getUserById } from '../services/userService.js';
import { createBudget, listBudgets, getBudget, updateBudget } from '../services/budgetService.js';

export async function create(req, res) {
  const budget = await createBudget(req.user.id, req.body);
  res.status(201).json({ data: budget, meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}

export async function list(req, res) {
  res.json({ data: await listBudgets(req.user.id), meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}

export async function get(req, res) {
  res.json({ data: await getBudget(req.user.id, req.params.month), meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}

export async function update(req, res) {
  res.json({ data: await updateBudget(req.user.id, req.params.month, req.body), meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}
