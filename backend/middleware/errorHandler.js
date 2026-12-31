import { sanitizeSecretText } from '../config/env.js';

export function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function apiNotFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: 'API route not found: ' + req.method + ' ' + req.originalUrl,
  });
}

export function apiErrorHandler(err, req, res, next) {
  if (!req.path.startsWith('/api')) {
    next(err);
    return;
  }

  if (res.headersSent) {
    next(err);
    return;
  }

  let statusCode = 500;
  let message = 'An unexpected server error occurred';

  if (err && err.code === 'CORS_ORIGIN_DENIED') {
    statusCode = 403;
    message = 'Origin not allowed by CORS policy';
  } else if (err && typeof err.statusCode === 'number') {
    statusCode = err.statusCode;
    message = sanitizeSecretText(err.message);
  } else if (err && err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON request body';
  } else if (err && err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier format';
  } else if (err && err.name === 'ValidationError') {
    statusCode = 400;
    message = sanitizeSecretText(err.message);
  } else if (err && err.code === 11000) {
    statusCode = 409;
    message = 'A record with that unique value already exists';
  } else if (err instanceof Error) {
    message = sanitizeSecretText(err.message);
  }

  if (statusCode >= 500) {
    console.error('[API Error]', sanitizeSecretText(err instanceof Error ? err.message : String(err)));
  }

  res.status(statusCode).json({
    success: false,
    message: message,
  });
}
