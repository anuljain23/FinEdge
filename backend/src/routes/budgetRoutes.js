import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBudget, validateBudgetMonth } from '../middleware/validateBudget.js';
import * as controller from '../controllers/budgetController.js';

export const budgetRoutes = Router();

// Budget ownership is always derived from the verified JWT.
budgetRoutes.use(authenticate);
budgetRoutes.post('/', validateBudget, controller.create);
budgetRoutes.get('/', controller.list);
budgetRoutes.get('/:month', validateBudgetMonth, controller.get);
budgetRoutes.put('/:month', validateBudgetMonth, validateBudget, controller.update);
