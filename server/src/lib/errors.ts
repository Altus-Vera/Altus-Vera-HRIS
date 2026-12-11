/** Errors thrown by services; the error middleware maps them to HTTP responses. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly title: string,
    readonly errors: string[] = [],
  ) {
    super(errors[0] ?? title);
  }
}

export class ValidationError extends AppError {
  constructor(errors: string[]) {
    super(400, 'Validation failed', errors);
  }
}

export class NotFoundError extends AppError {
  constructor(entity: string, key: unknown) {
    super(404, 'Resource not found', [`${entity} with key '${String(key)}' was not found.`]);
  }
}

export class BusinessRuleError extends AppError {
  constructor(rule: string) {
    super(422, 'Business rule violation', [`Business rule violated: ${rule}`]);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(401, 'Unauthorized', [message]);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action.') {
    super(403, 'Forbidden', [message]);
  }
}

/** A plain 400 with a `{ message }` body, as the import/export endpoints return. */
export class BadRequestMessage extends Error {
  constructor(message: string) {
    super(message);
  }
}
