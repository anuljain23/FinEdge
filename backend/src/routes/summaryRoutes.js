import { Router } from 'express';
import { summary } from '../controllers/summaryController.js';
import { authenticate } from '../middleware/auth.js';
import { validateTransactionFilters } from '../middleware/validator.js';

export const summaryRoutes = Router();

// Only authenticated users can see their own financial summary.
summaryRoutes.use(authenticate);

// Summary filters use the same validation rules as transaction listing.
summaryRoutes.get('/', validateTransactionFilters, summary);
