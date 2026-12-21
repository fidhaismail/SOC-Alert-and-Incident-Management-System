const jwt = require('jsonwebtoken');
const authMiddleware = require('../src/middleware/auth.middleware');
const roleMiddleware = require('../src/middleware/role.middleware');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

describe('auth middleware', () => {
  const secret = 'jest-test-jwt-secret';

  beforeEach(() => {
    process.env.JWT_SECRET = secret;
  });

  test('rejects requests without a token', () => {
    const req = { headers: {} };
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: 'No token provided' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects malformed or invalid tokens', () => {
    const req = { headers: { authorization: 'not-a-valid-jwt' } };
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: 'Invalid token' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects expired tokens', () => {
    const token = jwt.sign({ user_id: 1, role: 'Analyst' }, secret, { expiresIn: -10 });
    const req = { headers: { authorization: token } };
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: 'Invalid token' });
    expect(next).not.toHaveBeenCalled();
  });

  test('returns 500 when JWT_SECRET is missing', () => {
    delete process.env.JWT_SECRET;
    const token = jwt.sign({ user_id: 1, role: 'Analyst' }, secret);
    const req = { headers: { authorization: token } };
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ message: 'JWT secret is not configured' });
    expect(next).not.toHaveBeenCalled();
  });

  test('attaches decoded user and calls next for a valid token', () => {
    const token = jwt.sign({ user_id: 7, role: 'Manager' }, secret, { expiresIn: '1h' });
    const req = { headers: { authorization: token } };
    const res = mockRes();
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toMatchObject({ user_id: 7, role: 'Manager' });
    expect(res.statusCode).toBe(200);
  });
});

describe('role middleware', () => {
  test('allows a user with a required single role', () => {
    const req = { user: { role: 'Manager' } };
    const res = mockRes();
    const next = jest.fn();

    roleMiddleware('Manager')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  test('rejects a user with the wrong role', () => {
    const req = { user: { role: 'Analyst' } };
    const res = mockRes();
    const next = jest.fn();

    roleMiddleware('Manager')(req, res, next);

    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ message: 'Access denied' });
    expect(next).not.toHaveBeenCalled();
  });

  test('allows any role in an array', () => {
    const req = { user: { role: 'Administrator' } };
    const res = mockRes();
    const next = jest.fn();

    roleMiddleware(['Analyst', 'Manager', 'Administrator'])(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});
