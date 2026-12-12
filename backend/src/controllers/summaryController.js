import * as service from '../services/summaryService.js';
export async function summary(req, res) { res.json({ data: await service.getSummary(req.query) }); }
export async function categories(req, res) { res.json({ data: await service.getCategoryBreakdown(req.query) }); }
export async function trends(req, res) { res.json({ data: await service.getMonthlyTrends(req.query) }); }
