import { Router } from 'express';
import * as controller from '../controllers/transactionController.js';
import { authenticate } from '../middleware/auth.js';
import { validateTransaction, validateTransactionFilters } from '../middleware/validator.js';
import { validatePatch } from '../middleware/validatePatch.js';

export const transactionRoutes = Router();

// Apply JWT authentication to every transaction endpoint before validation or handling.
transactionRoutes.use(authenticate);

// Collection routes: create a transaction or list the current user's transactions.
transactionRoutes.post('/', validateTransaction, controller.create);
transactionRoutes.get('/', validateTransactionFilters, controller.list);

// Item routes: the service verifies ownership before reading or changing a record.
transactionRoutes.get('/:id', controller.get);
transactionRoutes.patch('/:id', validatePatch, controller.patch);
transactionRoutes.delete('/:id', controller.remove);
