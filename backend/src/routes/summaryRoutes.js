import { Router } from 'express';
import { summary, categories, trends } from '../controllers/summaryController.js';
import { authenticate } from '../middleware/auth.js';
import { validateFilters } from '../middleware/validateFilters.js';

export const summaryRoutes = Router();

// Authentication runs before filters: anonymous callers never see reports.
summaryRoutes.use(authenticate);
summaryRoutes.use(validateFilters);

summaryRoutes.get('/', summary);
summaryRoutes.get('/categories', categories);
summaryRoutes.get('/trends', trends);
