import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AlertCreate from '../pages/AlertCreate.jsx';
import { showToast } from '../utils/toast.js';

jest.mock('../api.js', () => ({
  __esModule: true,
  default: { createAlert: jest.fn() },
}));
jest.mock('../contexts/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../utils/toast.js', () => ({ showToast: jest.fn() }));

const api = require('../api.js').default;
const { useAuth } = require('../contexts/AuthContext.jsx');

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/alerts/create']}>
      <Routes>
        <Route path="/alerts/create" element={<AlertCreate />} />
        <Route path="/alerts" element={<div>Alerts Route</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('AlertCreate page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      user: { user_id: 3, role: 'Analyst' },
      requireAuth: jest.fn(() => true),
    });
  });

  test('validates required fields before calling API', () => {
    renderPage();
    fireEvent.submit(document.querySelector('form'));

    expect(screen.getByText('All fields are required')).toBeInTheDocument();
    expect(api.createAlert).not.toHaveBeenCalled();
  });

  test('submits trimmed alert payload and navigates to alerts list', async () => {
    api.createAlert.mockResolvedValue({ message: 'Alert created successfully', data: { alert_id: 1 } });
    renderPage();

    fireEvent.change(screen.getByPlaceholderText('Alert description'), { target: { value: '  Suspicious login  ' } });
    fireEvent.change(document.querySelector('#severity'), { target: { value: 'High' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    await waitFor(() => expect(api.createAlert).toHaveBeenCalledWith({
      description: 'Suspicious login',
      severity: 'High',
      created_by: 3,
    }));
    expect(showToast).toHaveBeenCalledWith('Alert created', 'success');
    expect(await screen.findByText('Alerts Route')).toBeInTheDocument();
  });

  test('shows loading state and API error message', async () => {
    let rejectCreate;
    api.createAlert.mockImplementation(() => new Promise((resolve, reject) => { rejectCreate = reject; }));
    renderPage();

    fireEvent.change(screen.getByPlaceholderText('Alert description'), { target: { value: 'Bad alert' } });
    fireEvent.change(document.querySelector('#severity'), { target: { value: 'Low' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    expect(screen.getByRole('button', { name: 'Creating...' })).toBeDisabled();
    rejectCreate(new Error('Missing required fields'));

    expect(await screen.findByText('Missing required fields')).toBeInTheDocument();
    expect(showToast).toHaveBeenCalledWith('Missing required fields', 'error');
    expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled();
  });
});
