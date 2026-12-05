import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { api, app, BASE, useCleanup } from './helpers.js';

describe('auth', () => {
  useCleanup();

  it('signs in the seeded admin and returns a token with roles', async () => {
    const res = await request(app).post(`${BASE}/auth/login`).send({ username: 'admin', password: process.env.SEED_ADMIN_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ username: 'admin', roles: expect.arrayContaining(['Admin']) });
    expect(typeof res.body.token).toBe('string');
  });

  it('rejects unknown users with 401', async () => {
    const res = await request(app).post(`${BASE}/auth/login`).send({ username: 'no-such-user-vitest', password: 'x' });
    expect(res.status).toBe(401);
  });

  it('validates the login body', async () => {
    const res = await request(app).post(`${BASE}/auth/login`).send({});
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ status: 400, errors: expect.any(Array) });
  });

  it('requires a bearer token on protected routes', async () => {
    expect((await request(app).get(`${BASE}/employees`)).status).toBe(401);
    expect((await request(app).get(`${BASE}/employees`).set('Authorization', 'Bearer not-a-token')).status).toBe(401);
  });

  it('serves health and security headers', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('returns the JSON 404 shape for unknown endpoints', async () => {
    const res = await api.get('/no-such-endpoint');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ title: 'Resource not found', status: 404, errors: ['The requested endpoint does not exist.'] });
  });
});
