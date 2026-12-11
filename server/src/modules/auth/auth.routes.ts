import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../../config/env.js';
import { authController } from './auth.controller.js';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { title: 'Too many requests', status: 429, errors: ['Too many login attempts. Try again later.'] },
});

export const authRoutes = Router().post('/login', loginLimiter, authController.login);
