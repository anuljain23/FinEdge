import { Router } from 'express';
import { summary, categories, trends } from '../controllers/summaryController.js';
import { validateFilters } from '../middleware/validateFilters.js';
export const summaryRoutes = Router();
summaryRoutes.use(validateFilters);
summaryRoutes.get('/', summary);
summaryRoutes.get('/categories', categories);
summaryRoutes.get('/trends', trends);
