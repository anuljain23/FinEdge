import { Router } from 'express';
import { summary } from '../controllers/summaryController.js';
import { authenticate } from '../middleware/auth.js';
import { validateTransactionFilters } from '../middleware/validator.js';

export const summaryRoutes = Router();
summaryRoutes.use(authenticate);
summaryRoutes.get('/', validateTransactionFilters, summary);
