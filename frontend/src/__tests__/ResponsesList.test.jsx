import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ResponsesList from '../pages/ResponsesList.jsx';
import { showToast } from '../utils/toast.js';

jest.mock('../api.js', () => ({
  __esModule: true,
  default: { getResponses: jest.fn(), createResponse: jest.fn() },
}));
jest.mock('../contexts/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../utils/toast.js', () => ({ showToast: jest.fn() }));

const api = require('../api.js').default;
const { useAuth } = require('../contexts/AuthContext.jsx');

const responses = [
  { action_id: 1, incident_id: 4, action_type: 'ISOLATE', action_description: 'Isolated host', action_timestamp: '2026-01-01' },
  { action_id: 2, incident_id: 5, action_type: 'BLOCK', action_description: 'Blocked IP', action_timestamp: '2026-01-02' },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <ResponsesList />
    </MemoryRouter>
  );
}

describe('ResponsesList page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      user: { user_id: 3, role: 'Analyst' },
      requireAuth: jest.fn(() => true),
    });
    api.getResponses.mockResolvedValue(responses);
  });

  test('loads responses and filters by incident id', async () => {
    renderPage();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(await screen.findByText('Isolated host')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Filter by incident id'), { target: { value: '5' } });
    expect(screen.getByText('Blocked IP')).toBeInTheDocument();
    expect(screen.queryByText('Isolated host')).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Filter by incident id'), { target: { value: '999' } });
    expect(screen.getByText('No response actions found')).toBeInTheDocument();
  });

  test('validates and creates a response action', async () => {
    api.createResponse.mockResolvedValue({ action_id: 3 });
    renderPage();
    await screen.findByText('Isolated host');

    fireEvent.submit(document.querySelector('form'));
    expect(showToast).toHaveBeenCalledWith('All fields required', 'error');

    fireEvent.change(screen.getByPlaceholderText('Incident ID'), { target: { value: '4' } });
    fireEvent.change(screen.getByPlaceholderText('Action type'), { target: { value: 'SCAN' } });
    fireEvent.change(screen.getByPlaceholderText('Action description'), { target: { value: ' Ran scan ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Action' }));

    await waitFor(() => expect(api.createResponse).toHaveBeenCalledWith({
      incident_id: 4,
      action_type: 'SCAN',
      action_description: 'Ran scan',
    }));
    expect(showToast).toHaveBeenCalledWith('Action added', 'success');
  });

  test('shows API load error', async () => {
    api.getResponses.mockRejectedValue(new Error('Responses unavailable'));
    renderPage();

    expect(await screen.findByText('Responses unavailable')).toBeInTheDocument();
  });
});
