import { getSummary } from '../services/summaryService.js';

// Pass the authenticated user's ID to ensure summaries never mix accounts.
export async function summary(req, res) {
  const result = await getSummary(req.user.id, req.query);

  res.json({ data: result });
}
