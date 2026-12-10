import { Router } from 'express';
import { summary } from '../controllers/summaryController.js';
import { requireUser } from '../middleware/requireUser.js';
export const summaryRoutes = Router();
summaryRoutes.use(requireUser);
summaryRoutes.get('/', summary);
