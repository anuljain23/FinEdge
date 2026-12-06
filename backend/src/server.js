import { app } from './app.js';
import { config } from './config.js';
app.listen(config.port, () => console.info(`FinEdge listening on http://localhost:${config.port}`));
