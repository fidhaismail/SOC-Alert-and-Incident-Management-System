import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import UsersList from '../pages/UsersList.jsx';
import { showToast } from '../utils/toast.js';

jest.mock('../api.js', () => ({
  __esModule: true,
  default: {
    getUsers: jest.fn(),
    createUser: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
  },
}));
jest.mock('../contexts/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../utils/toast.js', () => ({ showToast: jest.fn() }));

const api = require('../api.js').default;
const { useAuth } = require('../contexts/AuthContext.jsx');

const users = [
  { user_id: 1, user_name: 'admin', email: 'admin@example.test', role: 'Administrator' },
  { user_id: 2, user_name: 'manager', email: 'manager@example.test', role: 'Manager' },
  { user_id: 3, user_name: 'analyst', email: 'analyst@example.test', role: 'Analyst' },
];

describe('UsersList page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.values(api).forEach((fn) => fn.mockReset());
    useAuth.mockReturnValue({
      user: { user_id: 1, role: 'Administrator' },
      requireAuth: jest.fn(() => true),
      requireRole: jest.fn(() => true),
    });
    api.getUsers.mockResolvedValue(users);
    api.createUser.mockResolvedValue({ message: 'User created successfully' });
    api.updateUser.mockResolvedValue({ message: 'User updated successfully' });
    api.deleteUser.mockResolvedValue({ message: 'User deleted' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('shows loading, renders users, and handles empty and error states', async () => {
    let resolveUsers;
    api.getUsers.mockReturnValue(new Promise((resolve) => { resolveUsers = resolve; }));

    const { unmount } = render(<UsersList />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    resolveUsers(users);
    expect(await screen.findByText('admin@example.test')).toBeInTheDocument();
    expect(screen.getByText('manager@example.test')).toBeInTheDocument();
    expect(screen.getByText('analyst@example.test')).toBeInTheDocument();
    unmount();

    api.getUsers.mockResolvedValueOnce([]);
    const emptyRender = render(<UsersList />);
    expect(await screen.findByText('No users found')).toBeInTheDocument();
    emptyRender.unmount();

    api.getUsers.mockRejectedValueOnce(new Error('Users unavailable'));
    render(<UsersList />);
    expect(await screen.findByText('Users unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
  });

  test('validates and creates a user, then clears the form', async () => {
    render(<UsersList />);
    await screen.findByText('admin@example.test');

    fireEvent.submit(document.querySelector('form'));
    expect(showToast).toHaveBeenCalledWith('All fields required', 'error');
    expect(api.createUser).not.toHaveBeenCalled();

    fireEvent.change(document.getElementById('user_name'), { target: { value: '  new_user  ' } });
    fireEvent.change(document.getElementById('email'), { target: { value: '  new_user@example.test  ' } });
    fireEvent.change(document.getElementById('password'), { target: { value: 'Secret123!' } });
    fireEvent.change(document.getElementById('role'), { target: { value: 'Analyst' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create User' }));

    await waitFor(() => expect(api.createUser).toHaveBeenCalledWith({
      user_name: 'new_user',
      email: 'new_user@example.test',
      password: 'Secret123!',
      role: 'Analyst',
    }));
    expect(showToast).toHaveBeenCalledWith('User created', 'success');
    await waitFor(() => expect(api.getUsers).toHaveBeenCalledTimes(2));
    expect(document.getElementById('user_name').value).toBe('');
    expect(document.getElementById('email').value).toBe('');
    expect(document.getElementById('password').value).toBe('');
    expect(document.getElementById('role').value).toBe('');
  });

  test('shows user creation errors via toast', async () => {
    api.createUser.mockRejectedValue(new Error('Email already exists'));
    render(<UsersList />);
    await screen.findByText('admin@example.test');

    fireEvent.change(document.getElementById('user_name'), { target: { value: 'duplicate' } });
    fireEvent.change(document.getElementById('email'), { target: { value: 'admin@example.test' } });
    fireEvent.change(document.getElementById('password'), { target: { value: 'Secret123!' } });
    fireEvent.change(document.getElementById('role'), { target: { value: 'Analyst' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create User' }));

    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Email already exists', 'error'));
    expect(api.getUsers).toHaveBeenCalledTimes(1);
  });

  test('edits a user and hides the edit form after update', async () => {
    render(<UsersList />);
    await screen.findByText('admin@example.test');

    fireEvent.click(document.querySelector('.edit-btn[data-user-id="2"]'));
    expect(document.getElementById('editWrap').className).not.toContain('hidden');
    expect(screen.getByLabelText('Edit user name')).toHaveValue('manager');
    expect(screen.getByLabelText('Edit user email')).toHaveValue('manager@example.test');
    expect(screen.getByLabelText('Edit user role')).toHaveValue('Manager');

    fireEvent.change(screen.getByLabelText('Edit user name'), { target: { value: '  renamed  ' } });
    fireEvent.change(screen.getByLabelText('Edit user email'), { target: { value: '  renamed@example.test  ' } });
    fireEvent.change(screen.getByLabelText('Edit user role'), { target: { value: 'Administrator' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update User' }));

    await waitFor(() => expect(api.updateUser).toHaveBeenCalledWith(2, {
      user_name: 'renamed',
      email: 'renamed@example.test',
      role: 'Administrator',
    }));
    expect(showToast).toHaveBeenCalledWith('User updated', 'success');
    await waitFor(() => expect(api.getUsers).toHaveBeenCalledTimes(2));
    expect(document.getElementById('editWrap').className).toContain('hidden');

    fireEvent.click(document.querySelector('.edit-btn[data-user-id="2"]'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(document.getElementById('editWrap').className).toContain('hidden');
  });

  test('shows update errors and keeps the edit form open', async () => {
    api.updateUser.mockRejectedValue(new Error('Update failed'));
    render(<UsersList />);
    await screen.findByText('admin@example.test');

    fireEvent.click(document.querySelector('.edit-btn[data-user-id="2"]'));
    fireEvent.click(screen.getByRole('button', { name: 'Update User' }));

    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Update failed', 'error'));
    expect(document.getElementById('editWrap').className).not.toContain('hidden');
    expect(screen.getByRole('button', { name: 'Update User' })).not.toBeDisabled();
    expect(api.getUsers).toHaveBeenCalledTimes(1);
  });

  test('confirms before deleting, cancels the edit state, and refreshes users', async () => {
    const confirmSpy = jest.spyOn(window, 'confirm');
    render(<UsersList />);
    await screen.findByText('admin@example.test');

    fireEvent.click(document.querySelector('.edit-btn[data-user-id="2"]'));
    confirmSpy.mockReturnValue(false);
    fireEvent.click(document.querySelector('.del-btn[data-user-id="2"]'));
    expect(api.deleteUser).not.toHaveBeenCalled();
    expect(document.getElementById('editWrap').className).not.toContain('hidden');

    confirmSpy.mockReturnValue(true);
    fireEvent.click(document.querySelector('.del-btn[data-user-id="2"]'));

    await waitFor(() => expect(api.deleteUser).toHaveBeenCalledWith(2));
    expect(showToast).toHaveBeenCalledWith('User deleted', 'success');
    await waitFor(() => expect(api.getUsers).toHaveBeenCalledTimes(2));
    expect(document.getElementById('editWrap').className).toContain('hidden');
  });

  test('shows delete errors via toast', async () => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    api.deleteUser.mockRejectedValue(new Error('Delete failed'));
    render(<UsersList />);
    await screen.findByText('admin@example.test');

    fireEvent.click(document.querySelector('.del-btn[data-user-id="3"]'));

    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Delete failed', 'error'));
    expect(api.getUsers).toHaveBeenCalledTimes(1);
  });
});
