const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { resetDb, seedUsers, tokenFor, closeDb } = require('./helpers/db');

describe('authentication and protected-route API integration', () => {
  let users;

  beforeEach(async () => {
    await resetDb();
    users = await seedUsers();
  });

  afterAll(closeDb);

  test('POST /auth/login returns a valid JWT for valid credentials', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ user_name: 'test_admin', password: 'TestPass123!' });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded.user_id).toBe(users.admin.user_id);
    expect(decoded.role).toBe('Administrator');
    expect(decoded.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  test('POST /auth/login rejects invalid password with 401', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ user_name: 'test_admin', password: 'WrongPassword!' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ message: 'Invalid password' });
  });

  test('POST /auth/login returns 404 for unknown user', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ user_name: 'does_not_exist', password: 'whatever' });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'User not found' });
  });

  test('POST /auth/login validates missing credentials with 400', async () => {
    const missingPassword = await request(app)
      .post('/auth/login')
      .send({ user_name: 'test_admin' });
    expect(missingPassword.status).toBe(400);

    const emptyBody = await request(app).post('/auth/login').send({});
    expect(emptyBody.status).toBe(400);
  });

  test('protected route rejects missing, invalid, and expired tokens', async () => {
    const missing = await request(app).get('/test/protected');
    expect(missing.status).toBe(401);
    expect(missing.body).toEqual({ message: 'No token provided' });

    const invalid = await request(app)
      .get('/test/protected')
      .set('Authorization', 'not-a-jwt');
    expect(invalid.status).toBe(401);
    expect(invalid.body).toEqual({ message: 'Invalid token' });

    const expired = jwt.sign(
      { user_id: users.analyst.user_id, role: 'Analyst' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .get('/test/protected')
      .set('Authorization', expired);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body).toEqual({ message: 'Invalid token' });
  });

  test('valid token reaches protected route and returns decoded identity', async () => {
    const token = tokenFor(users.manager);
    const res = await request(app)
      .get('/test/protected')
      .set('Authorization', token);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      user_id: users.manager.user_id,
      role: 'Manager',
    });
  });

  test('manager-only route enforces role restrictions', async () => {
    const allowed = await request(app)
      .get('/test/manager')
      .set('Authorization', tokenFor(users.manager));
    expect(allowed.status).toBe(200);

    for (const key of ['admin', 'analyst']) {
      const denied = await request(app)
        .get('/test/manager')
        .set('Authorization', tokenFor(users[key]));
      expect(denied.status).toBe(403);
      expect(denied.body).toEqual({ message: 'Access denied' });
    }
  });
});
