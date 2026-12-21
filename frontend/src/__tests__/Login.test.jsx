import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from '../pages/Login.jsx';

jest.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: jest.fn(),
}));
jest.mock('../utils/toast.js', () => ({
  showToast: jest.fn(),
}));

const { useAuth } = require('../contexts/AuthContext.jsx');
const { showToast } = require('../utils/toast.js');

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<div>Dashboard Route</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Login page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      login: jest.fn(),
      isAuthenticated: false,
      loading: false,
    });
  });

  test('validates required username and password', () => {
    renderLogin();
    const form = document.querySelector('form');

    fireEvent.submit(form);
    expect(screen.getByText('Username is required')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'alice' } });
    fireEvent.submit(form);
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  test('shows loading state and redirects after successful login', async () => {
    let resolveLogin;
    const login = jest.fn(() => new Promise((resolve) => { resolveLogin = resolve; }));
    useAuth.mockReturnValue({ login, isAuthenticated: false, loading: false });
    renderLogin();

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: '  alice  ' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Secret123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(screen.getByRole('button', { name: 'Logging in...' })).toBeDisabled();
    expect(login).toHaveBeenCalledWith('alice', 'Secret123!');

    resolveLogin({ token: 'token' });
    expect(await screen.findByText('Dashboard Route')).toBeInTheDocument();
    expect(showToast).toHaveBeenCalledWith('Login successful', 'success');
  });

  test('displays backend login error message', async () => {
    const login = jest.fn().mockRejectedValue(new Error('Invalid password'));
    useAuth.mockReturnValue({ login, isAuthenticated: false, loading: false });
    renderLogin();

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'alice' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByText('Invalid password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled();
  });

  test('redirects already authenticated users to dashboard', async () => {
    useAuth.mockReturnValue({
      login: jest.fn(),
      isAuthenticated: true,
      loading: false,
    });
    renderLogin();

    await waitFor(() => expect(screen.getByText('Dashboard Route')).toBeInTheDocument());
  });
});
