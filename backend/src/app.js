import express from 'express';
import { budgetRoutes } from './routes/budgetRoutes.js';
import { userRoutes } from './routes/userRoutes.js';
import { transactionRoutes } from './routes/transactionRoutes.js';
import { summaryRoutes } from './routes/summaryRoutes.js';
import { logger } from './middleware/logger.js';
import { createCors } from './middleware/cors.js';
import { createRateLimiter } from './middleware/rateLimiter.js';
import { createSummaryCache } from './middleware/summaryCache.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';

const summaryCache = createSummaryCache({
  ttlMs: Number(process.env.SUMMARY_CACHE_TTL_MS ?? 30_000)
});

export const app = express();

app.use(logger);
app.use(createCors({
  origins: (process.env.CORS_ORIGINS ?? '').split(',').filter(Boolean)
}));
app.use(createRateLimiter({
  limit: Number(process.env.RATE_LIMIT_MAX ?? 1000),
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000)
}));
app.use(express.json());

// Invalidate cached summaries after successful transaction, budget, or
// preference writes. Other users' cached summaries remain untouched.
app.use(summaryCache.invalidateOnWrite);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/users', userRoutes);
app.use('/transactions', transactionRoutes);
app.use('/summary', summaryRoutes(summaryCache.cache));
app.use('/budgets', budgetRoutes);
app.use(notFound);
app.use(errorHandler);
