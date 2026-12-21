import { render, screen, waitFor } from '@testing-library/react';
import Dashboard from '../pages/Dashboard.jsx';

jest.mock('../api.js', () => ({
  __esModule: true,
  default: { getAlerts: jest.fn(), getIncidents: jest.fn(), getResponses: jest.fn() },
}));
jest.mock('../contexts/AuthContext.jsx', () => ({ useAuth: jest.fn() }));

const api = require('../api.js').default;
const { useAuth } = require('../contexts/AuthContext.jsx');

describe('Dashboard page', () => {
  const auth = {
    user: { user_id: 3, role: 'Analyst' },
    requireAuth: jest.fn(() => true),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue(auth);
  });

  test('shows loading state then aggregate statistics and recent activity', async () => {
    let resolveAlerts;
    api.getAlerts.mockReturnValue(new Promise((resolve) => { resolveAlerts = resolve; }));
    api.getIncidents.mockResolvedValue([
      { incident_id: 2, title: 'Open incident', incident_status: 'In Progress', priority: 'High' },
      { incident_id: 3, title: 'Closed incident', incident_status: 'Closed', priority: 'Low' },
    ]);
    api.getResponses.mockResolvedValue([
      { action_id: 1, action_type: 'ISOLATE' },
      { action_id: 2, action_type: 'BLOCK' },
    ]);

    render(<Dashboard />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    resolveAlerts([
      { alert_id: 1, alert_description: 'Critical alert', severity_level: 'Critical' },
      { alert_id: 2, alert_description: 'High alert', severity_level: 'High' },
    ]);

    await waitFor(() => expect(screen.queryByText('Loading...')).not.toBeInTheDocument());
    expect(screen.getByText('Critical Alerts').previousElementSibling).toHaveTextContent('1');
    expect(screen.getByText('High Alerts').previousElementSibling).toHaveTextContent('1');
    expect(screen.getByText('Open/In-Progress Incidents').previousElementSibling).toHaveTextContent('1');
    expect(screen.getByText('Response Actions').previousElementSibling).toHaveTextContent('2');
    expect(screen.getByText('Alert #1: Critical alert')).toBeInTheDocument();
    expect(screen.getByText('Incident #2: Open incident')).toBeInTheDocument();
    expect(screen.getByText('Role: Analyst')).toBeInTheDocument();
  });

  test('displays API load errors instead of crashing', async () => {
    api.getAlerts.mockRejectedValue(new Error('Dashboard data unavailable'));
    api.getIncidents.mockResolvedValue([]);
    api.getResponses.mockResolvedValue([]);

    render(<Dashboard />);

    expect(await screen.findAllByText('Dashboard data unavailable')).not.toHaveLength(0);
    expect(document.querySelector('#activity')).toHaveTextContent('Dashboard data unavailable');
  });
});
