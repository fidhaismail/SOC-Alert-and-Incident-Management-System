import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import RoleRoute from '../components/RoleRoute.jsx';
import { showToast } from '../utils/toast.js';

jest.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: jest.fn(),
}));
jest.mock('../utils/toast.js', () => ({
  showToast: jest.fn(),
}));

const { useAuth } = require('../contexts/AuthContext.jsx');

function renderNavbar() {
  return render(
    <MemoryRouter initialEntries={['/alerts']}>
      <Navbar />
    </MemoryRouter>
  );
}

describe('Navbar, ProtectedRoute, and RoleRoute guards', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Navbar hides when unauthenticated or on public route', () => {
    useAuth.mockReturnValue({ user: null, isAuthenticated: false, loading: false, logout: jest.fn() });
    const { container } = renderNavbar();
    expect(container).toBeEmptyDOMElement();
  });

  test('Navbar filters links by role and logout is clickable', () => {
    const logout = jest.fn();
    useAuth.mockReturnValue({
      user: { user_id: 3, role: 'Analyst' },
      isAuthenticated: true,
      loading: false,
      logout,
    });
    renderNavbar();

    const labels = screen.getAllByRole('link').map((a) => a.textContent.trim());
    expect(labels).toContain('New Alert');
    expect(labels).not.toContain('Users');
    expect(screen.getByText('Role: Analyst')).toBeInTheDocument();

    screen.getByText('Logout').click();
    expect(logout).toHaveBeenCalledTimes(1);
  });

  test('ProtectedRoute redirects unauthenticated users and renders children when authenticated', async () => {
    useAuth.mockReturnValue({ isAuthenticated: false, loading: false });
    const { unmount } = render(
      <MemoryRouter initialEntries={['/private']}>
        <Routes>
          <Route path="/private" element={<ProtectedRoute><div>Secret Page</div></ProtectedRoute>} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText('Login Page')).toBeInTheDocument());
    expect(screen.queryByText('Secret Page')).not.toBeInTheDocument();
    unmount();

    useAuth.mockReturnValue({ isAuthenticated: true, loading: false });
    render(
      <MemoryRouter initialEntries={['/private']}>
        <Routes>
          <Route path="/private" element={<ProtectedRoute><div>Secret Page</div></ProtectedRoute>} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Secret Page')).toBeInTheDocument();
  });

  test('ProtectedRoute renders nothing while auth is loading', () => {
    useAuth.mockReturnValue({ isAuthenticated: false, loading: true });
    const { container } = render(
      <MemoryRouter initialEntries={['/private']}>
        <Routes>
          <Route path="/private" element={<ProtectedRoute><div>Secret Page</div></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>
    );
    expect(container).toBeEmptyDOMElement();
  });

  test('RoleRoute allows authorized role and blocks unauthorized role with toast', async () => {
    useAuth.mockReturnValue({ user: { user_id: 1, role: 'Analyst' } });
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin" element={<RoleRoute roles={['Administrator']}><div>Admin Page</div></RoleRoute>} />
          <Route path="/" element={<div>Home Page</div>} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText('Home Page')).toBeInTheDocument());
    expect(screen.queryByText('Admin Page')).not.toBeInTheDocument();
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Access denied for your role', 'error'));
    unmount();

    useAuth.mockReturnValue({ user: { user_id: 2, role: 'Administrator' } });
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin" element={<RoleRoute roles={['Administrator']}><div>Admin Page</div></RoleRoute>} />
          <Route path="/" element={<div>Home Page</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Admin Page')).toBeInTheDocument();
  });

  test('RoleRoute renders nothing when no user is loaded', () => {
    useAuth.mockReturnValue({ user: null });
    const { container } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin" element={<RoleRoute roles={['Administrator']}><div>Admin Page</div></RoleRoute>} />
        </Routes>
      </MemoryRouter>
    );
    expect(container).toBeEmptyDOMElement();
  });
});
