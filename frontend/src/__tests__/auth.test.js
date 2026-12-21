import { makeToken } from './tokenHelper.js';

jest.mock('../navigation.js', () => ({
  redirect: jest.fn(),
}));

const auth = require('../auth.js');
const { redirect } = require('../navigation.js');

describe('frontend auth request helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    window.history.replaceState({}, '', '/incidents');
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = undefined;
    jest.restoreAllMocks();
  });

  test('login stores token and decoded user identity', async () => {
    const token = makeToken({ user_id: 7, role: 'Manager' });
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ token }),
    });

    const result = await auth.login('alice', 'Secret123!');

    expect(result).toEqual({ token });
    expect(localStorage.getItem('token')).toBe(token);
    expect(JSON.parse(localStorage.getItem('user'))).toEqual({ user_id: 7, role: 'Manager' });
    expect(global.fetch).toHaveBeenCalledWith(
      '/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ user_name: 'alice', password: 'Secret123!' }),
      })
    );
  });

  test('request sends raw token header and returns parsed JSON', async () => {
    localStorage.setItem('token', 'token-value');
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [1, 2] }),
    });

    const data = await auth.request('/api/v1/alerts');

    expect(data).toEqual({ data: [1, 2] });
    expect(global.fetch.mock.calls[0][1].headers).toMatchObject({
      Authorization: 'token-value',
      'Content-Type': 'application/json',
    });
  });

  test('request uses empty Authorization when no token and supports custom headers', async () => {
    global.fetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ ok: true }) });

    await auth.request('/public', { headers: { 'X-Test': 'yes' } });

    const config = global.fetch.mock.calls[0][1];
    expect(config.headers).toEqual({ 'Content-Type': 'application/json', 'X-Test': 'yes' });
    expect(config.headers).not.toHaveProperty('Authorization');
  });

  test('request throws backend error message for non-OK responses and handles empty bodies', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Access denied' }),
    });
    await expect(auth.request('/users')).rejects.toThrow('Access denied');

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => { throw new Error('invalid json'); },
    });
    await expect(auth.request('/boom')).rejects.toThrow('HTTP 500');
  });

  test('401 on login path returns backend message without redirect', async () => {
    localStorage.setItem('token', 'old');
    localStorage.setItem('user', JSON.stringify({ user_id: 1, role: 'Administrator' }));
    global.fetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Invalid password' }),
    });

    await expect(auth.login('alice', 'bad')).rejects.toThrow('Invalid password');
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(redirect).not.toHaveBeenCalled();
  });

  test('401 on protected request clears session and redirects to login', async () => {
    localStorage.setItem('token', 'stale');
    localStorage.setItem('user', JSON.stringify({ user_id: 1, role: 'Analyst' }));
    global.fetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Invalid token' }),
    });

    await expect(auth.request('/api/v1/alerts')).rejects.toThrow('Invalid token');
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(redirect).toHaveBeenCalledWith('/login');
  });

  test('401 uses default Unauthorized reason and does not redirect when already on /login', async () => {
    window.history.replaceState({}, '', '/login');
    localStorage.setItem('token', 'stale');
    global.fetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });

    await expect(auth.request('/api/v1/alerts')).rejects.toThrow('Unauthorized');
    expect(redirect).not.toHaveBeenCalled();
  });

  test('requireAuth and requireRole enforce local session state', () => {
    expect(auth.requireAuth()).toBe(false);
    expect(redirect).toHaveBeenCalledWith('/login');

    localStorage.setItem('token', 'valid-token');
    expect(auth.requireAuth()).toBe(true);

    localStorage.setItem('user', JSON.stringify({ user_id: 2, role: 'Manager' }));
    expect(auth.requireRole(['Manager'])).toBe(true);
    expect(auth.requireRole(['Administrator'])).toBe(false);
    expect(auth.requireRole(['Analyst'])).toBe(false);
  });

  test('logout clears session and redirects; parseJwt handles malformed tokens', () => {
    localStorage.setItem('token', 'valid-token');
    localStorage.setItem('user', JSON.stringify({ user_id: 2, role: 'Analyst' }));

    auth.logout();

    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(redirect).toHaveBeenCalledWith('/login');
    expect(auth.parseJwt('not-a-token')).toBeNull();
  });

  test('session helpers read, write, and clear local storage', () => {
    auth.setUser({ user_id: 5, role: 'Manager' });
    expect(auth.readUser()).toEqual({ user_id: 5, role: 'Manager' });
    expect(auth.getToken()).toBe('');

    localStorage.setItem('token', 'abc');
    expect(auth.getToken()).toBe('abc');
    auth.clearSession();
    expect(auth.readUser()).toBeNull();
    expect(auth.getToken()).toBe('');

    localStorage.setItem('user', '{invalid json');
    expect(auth.readUser()).toBeNull();
  });
});
