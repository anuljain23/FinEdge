import { app } from './app.js';
import { config } from './config.js';

// no secret means no tokens can be signed, so stop right away
if (!config.jwtSecret) {
  console.error('JWT_SECRET is missing in .env');
  process.exit(1);
}

app.listen(config.port, () => {
  console.info(`FinEdge listening on http://localhost:${config.port}`);
});
