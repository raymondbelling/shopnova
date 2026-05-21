export class AppError extends Error {
  constructor(
    public override message: string,
    public statusCode: number,
    public code: string = 'INTERNAL_ERROR',
    public details?: Record<string, string>,
  ) { super(message); this.name = 'AppError'; }
}

export class UnauthorizedError extends AppError {
  constructor(msg = 'Unauthorized') { super(msg, 401, 'UNAUTHORIZED'); }
}

export class ForbiddenError extends AppError {
  constructor(msg = 'Forbidden') { super(msg, 403, 'FORBIDDEN'); }
}

export class NotFoundError extends AppError {
  constructor(resource: string) { super(`${resource} not found`, 404, 'NOT_FOUND'); }
}

export class ConflictError extends AppError {
  constructor(msg: string) { super(msg, 409, 'CONFLICT'); }
}

export class ValidationError extends AppError {
  constructor(details: Record<string, string>) {
    super('Validation failed', 400, 'VALIDATION_ERROR', details);
  }
}

export class RateLimitError extends AppError {
  constructor() { super('Too many requests', 429, 'RATE_LIMITED'); }
}
