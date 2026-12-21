import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App.jsx';
import { makeToken } from './tokenHelper.js';

jest.mock('../api.js', () => ({
  __esModule: true,
  default: {
    getAlerts: jest.fn(),
    getIncidents: jest.fn(),
    getResponses: jest.fn(),
    getAssets: jest.fn(),
    getAnalysts: jest.fn(),
    getUsers: jest.fn(),
    getIncident: jest.fn(),
    getResponsesByIncident: jest.fn(),
    getAssetsByIncident: jest.fn(),
    createAlert: jest.fn(),
    updateAlertStatus: jest.fn(),
    convertAlert: jest.fn(),
    linkAlertIncident: jest.fn(),
    analyzeAlert: jest.fn(),
    updateIncidentStatus: jest.fn(),
    assignAnalyst: jest.fn(),
    analyzeIncident: jest.fn(),
    createAsset: jest.fn(),
    linkAssetIncident: jest.fn(),
    createResponse: jest.fn(),
    createUser: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
  },
}));
jest.mock('../utils/toast.js', () => ({
  showToast: jest.fn(),
}));

const api = require('../api.js').default;
const { showToast } = require('../utils/toast.js');

function setSession(role, { expired = false, userId = 3 } = {}) {
  const token = makeToken({ user_id: userId, role }, { expired });
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify({ user_id: userId, role }));
}

function navLabels() {
  return screen.getAllByRole('link').map((a) => a.textContent.trim());
}

describe('App routing, protected routes, and role navigation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.replaceState({}, '', '/');
    api.getAlerts.mockResolvedValue([
      { alert_id: 1, alert_description: 'Critical alert', severity_level: 'Critical', status: 'New' },
    ]);
    api.getIncidents.mockResolvedValue([
      { incident_id: 1, title: 'Open incident', incident_status: 'Open', priority: 'High' },
    ]);
    api.getResponses.mockResolvedValue([
      { action_id: 1, incident_id: 1, action_type: 'ISOLATE', action_description: 'Isolated' },
    ]);
    api.getAssets.mockResolvedValue([
      { asset_id: 1, asset_name: 'Server A', asset_type: 'VM', ip_address: '10.0.0.1', criticality: 'High' },
    ]);
    api.getAnalysts.mockResolvedValue([
      { user_id: 3, user_name: 'analyst1', email: 'a@example.test', role: 'Analyst' },
    ]);
    api.getUsers.mockResolvedValue([
      { user_id: 1, user_name: 'admin', email: 'admin@example.test', role: 'Administrator' },
    ]);
  });

  test('redirects unauthenticated users from protected routes to /login', async () => {
    window.history.replaceState({}, '', '/alerts');
    render(<App />);

    expect(await screen.findByText('SOC Login')).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/login'));
    expect(screen.queryByText('Security Alerts')).not.toBeInTheDocument();
  });

  test('Analyst sees role-specific navigation and can access alert creation', async () => {
    setSession('Analyst');
    render(<App />);

    expect(await screen.findByText('Dashboard Overview')).toBeInTheDocument();
    expect(navLabels()).toEqual(['Dashboard', 'Alerts', 'New Alert', 'Incidents', 'Assets', 'Responses', 'Logout']);
    expect(screen.getAllByText('Role: Analyst').length).toBeGreaterThanOrEqual(1);
    expect(await screen.findByText('Critical Alerts')).toBeInTheDocument();

    await waitFor(() => expect(api.getAlerts).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('link', { name: 'New Alert' }));
    expect(await screen.findByRole('heading', { name: 'Create Alert' })).toBeInTheDocument();
  });

  test('Analyst is redirected away from Administrator-only /users route', async () => {
    setSession('Analyst');
    window.history.replaceState({}, '', '/users');
    render(<App />);

    expect(await screen.findByText('Dashboard Overview')).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    expect(showToast).toHaveBeenCalledWith('Access denied for your role', 'error');
  });

  test('Manager navigation hides New Alert and Users and blocks /alerts/create', async () => {
    setSession('Manager', { userId: 2 });
    window.history.replaceState({}, '', '/alerts/create');
    render(<App />);

    expect(await screen.findByText('Dashboard Overview')).toBeInTheDocument();
    expect(navLabels()).toEqual(['Dashboard', 'Alerts', 'Incidents', 'Assets', 'Responses', 'Logout']);
    expect(window.location.pathname).toBe('/');
  });

  test('Administrator can access /users and sees Users navigation only', async () => {
    setSession('Administrator', { userId: 1 });
    window.history.replaceState({}, '', '/users');
    render(<App />);

    expect(await screen.findByText('User Management')).toBeInTheDocument();
    expect(navLabels()).toEqual(['Dashboard', 'Alerts', 'Incidents', 'Assets', 'Responses', 'Users', 'Logout']);
    expect(await screen.findByText('admin@example.test')).toBeInTheDocument();
  });

  test('expired stored token is cleared and protected route redirects to login', async () => {
    setSession('Administrator', { userId: 1, expired: true });
    window.history.replaceState({}, '', '/incidents');
    render(<App />);

    expect(await screen.findByText('SOC Login')).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
    expect(window.location.pathname).toBe('/login');
  });

  test('unknown routes redirect authenticated users to dashboard', async () => {
    setSession('Analyst');
    window.history.replaceState({}, '', '/does-not-exist');
    render(<App />);

    expect(await screen.findByText('Dashboard Overview')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });
});
