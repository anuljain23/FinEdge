import * as service from '../services/summaryService.js';

export async function summary(req, res) {
  const result = await service.getSummary(req.user.id, req.query);
  res.json({ data: result });
}

export async function categories(req, res) {
  const result = await service.getCategoryBreakdown(req.user.id, req.query);
  res.json({ data: result });
}

export async function trends(req, res) {
  const result = await service.getMonthlyTrends(req.user.id, req.query);
  res.json({ data: result });
}
