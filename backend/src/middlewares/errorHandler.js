import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res, next) {
  next(new ApiError(404, `Route introuvable: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'Erreur serveur',
    details: err.details || null,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack
  });
}

