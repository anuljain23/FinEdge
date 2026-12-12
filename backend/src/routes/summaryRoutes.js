import { Router } from 'express';
import { summary, categories, trends } from '../controllers/summaryController.js';
import { authenticate } from '../middleware/auth.js';
import { validateFilters } from '../middleware/validateFilters.js';

// Cache only the overall summary endpoint, after authorization and validation.
export function summaryRoutes(summaryCache) {
  const router = Router();

  router.use(authenticate);
  router.use(validateFilters);
  router.get('/', summaryCache, summary);
  router.get('/categories', categories);
  router.get('/trends', trends);

  return router;
}
