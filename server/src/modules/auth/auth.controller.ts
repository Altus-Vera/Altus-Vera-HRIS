import type { Request, Response } from 'express';
import { parse } from '../../lib/http.js';
import { loginSchema } from './auth.schemas.js';
import { authService } from './auth.service.js';

export const authController = {
  async login(req: Request, res: Response) {
    const { username, password } = parse(loginSchema, req.body);
    res.json(await authService.login(username, password));
  },
};
