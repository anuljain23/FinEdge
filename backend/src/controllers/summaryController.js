import { getUserById } from '../services/userService.js';
// Summary HTTP handlers. The JWT middleware provides req.user.id, and
// the service uses that ID before running any financial calculations.
import * as service from '../services/summaryService.js';

// GET /summary: totals plus category and monthly report data.
export async function summary(req, res) {
  const result = await service.getSummary(req.user.id, req.query);
  res.json({ data: result, meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}

// GET /summary/categories: aggregate only the caller's filtered rows.
export async function categories(req, res) {
  const result = await service.getCategoryBreakdown(req.user.id, req.query);
  res.json({ data: result, meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}

// GET /summary/trends: chronological monthly results for this user.
export async function trends(req, res) {
  const result = await service.getMonthlyTrends(req.user.id, req.query);
  res.json({ data: result, meta: { currency: (await getUserById(req.user.id)).preferences.currency } });
}
