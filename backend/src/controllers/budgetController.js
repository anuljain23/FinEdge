import { createBudget, listBudgets, getBudget, updateBudget } from '../services/budgetService.js';

export async function create(req, res) {
  const budget = await createBudget(req.user.id, req.body);
  res.status(201).json({ data: budget });
}

export async function list(req, res) {
  res.json({ data: await listBudgets(req.user.id) });
}

export async function get(req, res) {
  res.json({ data: await getBudget(req.user.id, req.params.month) });
}

export async function update(req, res) {
  res.json({ data: await updateBudget(req.user.id, req.params.month, req.body) });
}
