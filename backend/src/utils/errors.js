// Attach an HTTP status to errors intentionally returned to API clients.
export class AppError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
