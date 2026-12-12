import { AppError } from '../utils/errors.js';

export function errorHandler(error, _req, res, _next) {
  // express.json() throws this when the body is not valid json
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Invalid JSON body' } });
  }

  // body is bigger than express.json() allows (100kb)
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: { message: 'Request body is too large' } });
  }

  // other client mistakes express marks as safe to show, e.g. a bad charset (415)
  if (error.expose && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: { message: error.message } });
  }

  // errors we threw on purpose carry their own status and message
  if (error instanceof AppError) {
    return res.status(error.status).json({ error: { message: error.message } });
  }

  // anything else is a bug, log it but don't show details to the client
  console.error(error);
  res.status(500).json({ error: { message: 'Internal server error' } });
}
