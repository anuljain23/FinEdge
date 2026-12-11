import { Router } from 'express';
import * as controller from '../controllers/transactionController.js';
import { authenticate } from '../middleware/auth.js';
import { validateTransaction, validateTransactionFilters } from '../middleware/validator.js';
import { validatePatch } from '../middleware/validatePatch.js';

export const transactionRoutes = Router();
transactionRoutes.use(authenticate);
transactionRoutes.post('/', validateTransaction, controller.create);
transactionRoutes.get('/', validateTransactionFilters, controller.list);
transactionRoutes.get('/:id', controller.get);
transactionRoutes.patch('/:id', validatePatch, controller.patch);
transactionRoutes.delete('/:id', controller.remove);
