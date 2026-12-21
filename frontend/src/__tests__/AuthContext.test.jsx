import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../contexts/AuthContext.jsx';
import { makeToken } from './tokenHelper.js';

jest.mock('../api.js', () => ({
  __esModule: true,
  default: { login: jest.fn() },
}));
jest.mock('../navigation.js', () => ({
  redirect: jest.fn(),
}));

const api = require('../api.js').default;
const { redirect } = require('../navigation.js');

function Consumer() {
  const { user, token, loading, isAuthenticated, login, logout } = useAuth();
  return (
    <div>
      <div data-testid="loading">{String(loading)}</div>
      <div data-testid="auth">{String(isAuthenticated)}</div>
      <div data-testid="role">{user?.role || 'none'}</div>
      <div data-testid="token">{token || 'none'}</div>
      <button onClick={() => login('alice', 'Secret123!')}>Do Login</button>
      <button onClick={logout}>Do Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.replaceState({}, '', '/');
  });

  test('restores a valid token from localStorage', async () => {
    const token = makeToken({ user_id: 4, role: 'Manager' });
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify({ user_id: 4, role: 'Manager' }));

    render(<AuthProvider><Consumer /></AuthProvider>);

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    expect(screen.getByTestId('auth')).toHaveTextContent('true');
    expect(screen.getByTestId('role')).toHaveTextContent('Manager');
    expect(screen.getByTestId('token')).toHaveTextContent(token);
  });

  test('clears an expired token from localStorage', async () => {
    const expired = makeToken({ user_id: 4, role: 'Analyst' }, { expired: true });
    localStorage.setItem('token', expired);
    localStorage.setItem('user', JSON.stringify({ user_id: 4, role: 'Analyst' }));

    render(<AuthProvider><Consumer /></AuthProvider>);

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    expect(screen.getByTestId('auth')).toHaveTextContent('false');
    expect(screen.getByTestId('role')).toHaveTextContent('none');
    expect(localStorage.getItem('token')).toBeNull();
  });

  test('login updates context state and localStorage', async () => {
    const token = makeToken({ user_id: 9, role: 'Administrator' });
    api.login.mockImplementation(async () => {
      localStorage.setItem('token', token);
      return { token };
    });

    render(<AuthProvider><Consumer /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    fireEvent.click(screen.getByText('Do Login'));

    await waitFor(() => expect(screen.getByTestId('role')).toHaveTextContent('Administrator'));
    expect(screen.getByTestId('auth')).toHaveTextContent('true');
    expect(screen.getByTestId('token')).toHaveTextContent(token);
    expect(JSON.parse(localStorage.getItem('user'))).toEqual({ user_id: 9, role: 'Administrator' });
  });

  test('logout clears state, localStorage, and redirects', async () => {
    const token = makeToken({ user_id: 4, role: 'Analyst' });
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify({ user_id: 4, role: 'Analyst' }));

    render(<AuthProvider><Consumer /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('auth')).toHaveTextContent('true'));

    fireEvent.click(screen.getByText('Do Logout'));

    expect(screen.getByTestId('auth')).toHaveTextContent('false');
    expect(screen.getByTestId('role')).toHaveTextContent('none');
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(redirect).toHaveBeenCalledWith('/login');
  });
});
