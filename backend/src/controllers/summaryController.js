import { getSummary } from '../services/summaryService.js';
export async function summary(req, res) { res.json({ data: await getSummary(req.query) }); }
