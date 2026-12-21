const request = require('supertest');
const app = require('../src/app');
const { resetDb, seedUsers, tokenFor, closeDb } = require('./helpers/db');

describe('rate limiting API integration', () => {
  let users;

  beforeEach(async () => {
    await resetDb();
    users = await seedUsers();
  });

  afterAll(closeDb);

  test('write limiter returns 429 after 100 requests in the window', async () => {
    for (let i = 0; i < 100; i++) {
      const res = await request(app)
        .post('/auth/login')
        .send({ user_name: 'missing_user_for_rate_limit', password: 'x' });
      expect(res.status).toBe(404);
    }

    const limited = await request(app)
      .post('/auth/login')
      .send({ user_name: 'missing_user_for_rate_limit', password: 'x' });
    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({ message: 'Too many requests, please try again later.' });
  });

  test('read limiter returns 429 after 300 requests in the window', async () => {
    const token = tokenFor(users.analyst);
    for (let i = 0; i < 300; i++) {
      const res = await request(app)
        .get('/api/v1/alerts')
        .set('Authorization', token);
      expect(res.status).toBe(200);
    }

    const limited = await request(app)
      .get('/api/v1/alerts')
      .set('Authorization', token);
    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({ message: 'Too many requests, please try again later.' });
  });
});
