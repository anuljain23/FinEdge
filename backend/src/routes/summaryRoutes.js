import { Router } from 'express';
import { summary, categories, trends } from '../controllers/summaryController.js';
import { authenticate } from '../middleware/auth.js';
import { validateFilters } from '../middleware/validateFilters.js';

export const summaryRoutes = Router();

// Authentication runs before filters: anonymous callers never see reports.
summaryRoutes.use(authenticate);
// Reuse the same query validation for totals, categories, and trends.
summaryRoutes.use(validateFilters);

// Overall financial summary, including the existing analytics breakdowns.
summaryRoutes.get('/', summary);
// Standalone category and monthly-trend endpoints share the user filter.
summaryRoutes.get('/categories', categories);
summaryRoutes.get('/trends', trends);
