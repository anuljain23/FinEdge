import { Router } from 'express';
import { summary } from '../controllers/summaryController.js';
export const summaryRoutes = Router();
summaryRoutes.get('/', summary);
