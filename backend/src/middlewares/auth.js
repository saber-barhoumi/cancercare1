import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/token.js';

export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.cookies?.cc_access_token;
  if (!token) throw new ApiError(401, 'Authentification requise');

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    throw new ApiError(401, 'Session expiree ou token invalide');
  }
  const user = await User.findById(payload.sub).select('+passwordHash');
  if (!user || user.status === 'suspended') throw new ApiError(401, 'Compte invalide ou suspendu');
  req.user = user;
  next();
});

export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new ApiError(403, 'Accès refusé pour ce rôle');
  }
  next();
};
