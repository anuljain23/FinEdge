import { app } from './app.js';
import { config, isWeakSecret } from './config.js';

// without a proper secret anyone could make their own tokens, so stop right away
if (isWeakSecret(config.jwtSecret)) {
  console.error('JWT_SECRET is missing or too weak, set a long random value in .env');
  process.exit(1);
}

app.listen(config.port, () => {
  console.info(`FinEdge listening on http://localhost:${config.port}`);
});
