import { Router } from 'express';
import * as controller from '../controllers/transactionController.js';
import { authenticate } from '../middleware/auth.js';
import { validateTransaction } from '../middleware/validator.js';
import { validatePatch } from '../middleware/validatePatch.js';
import { validateFilters } from '../middleware/validateFilters.js';

export const transactionRoutes = Router();

// Every transaction operation needs a valid JWT. Ownership is enforced again in
// the service layer, so knowing another user's transaction ID is not enough.
transactionRoutes.use(authenticate);

// Validate creation input before the controller; IDs and ownership are server-set.
transactionRoutes.post('/', validateTransaction, controller.create);
// List filters are validated before the service performs user-scoped filtering.
transactionRoutes.get('/', validateFilters, controller.list);
// Individual CRUD operations still check ownership inside the service.
transactionRoutes.get('/:id', controller.get);
transactionRoutes.patch('/:id', validatePatch, controller.patch);
transactionRoutes.delete('/:id', controller.remove);
