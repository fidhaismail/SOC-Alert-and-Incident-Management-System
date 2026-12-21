import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AlertsList from '../pages/AlertsList.jsx';
import { showToast } from '../utils/toast.js';

jest.mock('../api.js', () => ({
  __esModule: true,
  default: {
    getAlerts: jest.fn(),
    convertAlert: jest.fn(),
    updateAlertStatus: jest.fn(),
    linkAlertIncident: jest.fn(),
    analyzeAlert: jest.fn(),
  },
}));
jest.mock('../contexts/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../utils/toast.js', () => ({ showToast: jest.fn() }));

const api = require('../api.js').default;
const { useAuth } = require('../contexts/AuthContext.jsx');

const alerts = [
  { alert_id: 1, alert_description: 'Low alert', severity_level: 'Low', status: 'New', incident_id: null },
  { alert_id: 2, alert_description: 'High alert', severity_level: 'High', status: 'In Progress', incident_id: 4 },
  { alert_id: 3, alert_description: 'Critical alert', severity_level: 'Critical', status: 'Closed', incident_id: 5 },
];

function setupAuth(role = 'Analyst') {
  useAuth.mockReturnValue({
    user: { user_id: 3, role },
    requireAuth: jest.fn(() => true),
  });
}

describe('AlertsList page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.values(api).forEach((fn) => fn.mockReset());
    setupAuth();
    api.getAlerts.mockResolvedValue(alerts);
    api.convertAlert.mockResolvedValue({});
    api.updateAlertStatus.mockResolvedValue({});
    api.linkAlertIncident.mockResolvedValue({});
  });

  test('shows loading, renders sorted alerts, and filters by search, severity, and status', async () => {
    let resolveAlerts;
    api.getAlerts.mockReturnValue(new Promise((resolve) => { resolveAlerts = resolve; }));

    render(<AlertsList />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    resolveAlerts(alerts);
    expect(await screen.findByText('Low alert')).toBeInTheDocument();
    expect(screen.getAllByRole('row').map((row) => row.textContent).join(' ')).toMatch(/Critical alert.*High alert.*Low alert/);

    fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: 'critical' } });
    expect(screen.getByText('Critical alert')).toBeInTheDocument();
    expect(screen.queryByText('Low alert')).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: '' } });
    fireEvent.change(document.getElementById('sev'), { target: { value: 'High' } });
    expect(screen.getByText('High alert')).toBeInTheDocument();
    expect(screen.queryByText('Critical alert')).not.toBeInTheDocument();

    fireEvent.change(document.getElementById('sev'), { target: { value: '' } });
    fireEvent.change(document.getElementById('st'), { target: { value: 'Closed' } });
    expect(screen.getByText('Critical alert')).toBeInTheDocument();
    expect(screen.queryByText('High alert')).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: 'no-match' } });
    expect(screen.getByText('No alerts found')).toBeInTheDocument();
  });

  test('paginates alerts eight rows at a time', async () => {
    const many = Array.from({ length: 9 }, (_, idx) => ({
      alert_id: idx + 1,
      alert_description: `Alert ${idx + 1}`,
      severity_level: 'Low',
      status: 'New',
      incident_id: null,
    }));
    api.getAlerts.mockResolvedValue(many);

    render(<AlertsList />);
    await screen.findByText('Alert 9');
    expect(screen.queryByText('Alert 1')).not.toBeInTheDocument();
    expect(screen.getByText('Page 1/2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Prev' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Alert 1')).toBeInTheDocument();
    expect(screen.queryByText('Alert 9')).not.toBeInTheDocument();
    expect(screen.getByText('Page 2/2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Prev' }));
    expect(screen.getByText('Alert 9')).toBeInTheDocument();
    expect(screen.getByText('Page 1/2')).toBeInTheDocument();
  });

  test('updates alert status and reloads the list', async () => {
    render(<AlertsList />);
    await screen.findByText('Low alert');

    const statusSelect = screen.getByLabelText('Update status for alert 1');
    fireEvent.change(statusSelect, { target: { value: 'Closed' } });

    await waitFor(() => expect(api.updateAlertStatus).toHaveBeenCalledWith(1, 'Closed'));
    await waitFor(() => expect(api.getAlerts).toHaveBeenCalledTimes(2));
    expect(showToast).toHaveBeenCalledWith('Alert status updated', 'success');
  });

  test('shows status update errors while still refreshing the list', async () => {
    api.updateAlertStatus.mockRejectedValue(new Error('Forbidden'));

    render(<AlertsList />);
    await screen.findByText('Low alert');

    fireEvent.change(screen.getByLabelText('Update status for alert 1'), { target: { value: 'In Progress' } });

    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Forbidden', 'error'));
    await waitFor(() => expect(api.getAlerts).toHaveBeenCalledTimes(2));
  });

  test('escalates alerts and validates then links alerts to incidents', async () => {
    render(<AlertsList />);
    await screen.findByText('Low alert');

    fireEvent.click(document.querySelector('.esc-btn[data-alert-id="1"]'));
    await waitFor(() => expect(api.convertAlert).toHaveBeenCalledWith(1));
    expect(showToast).toHaveBeenCalledWith('Alert escalated', 'success');
    await waitFor(() => expect(api.getAlerts).toHaveBeenCalledTimes(2));

    fireEvent.click(document.querySelector('.link-prefill-btn[data-alert-id="1"]'));
    expect(screen.getByPlaceholderText('Alert ID to link').value).toBe('1');

    fireEvent.click(screen.getByRole('button', { name: 'Link Alert → Incident' }));
    expect(showToast).toHaveBeenCalledWith('Provide alert and incident ids', 'error');
    expect(api.linkAlertIncident).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText('Incident ID'), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: 'Link Alert → Incident' }));

    await waitFor(() => expect(api.linkAlertIncident).toHaveBeenCalledWith(1, 7));
    expect(showToast).toHaveBeenCalledWith('Linked successfully', 'success');
    expect(screen.getByPlaceholderText('Incident ID').value).toBe('');
  });

  test('runs AI analysis, escapes untrusted content, and escalates from the modal', async () => {
    let resolveAnalysis;
    api.analyzeAlert.mockReturnValue(new Promise((resolve) => { resolveAnalysis = resolve; }));

    render(<AlertsList />);
    await screen.findByText('Low alert');

    fireEvent.click(document.querySelector('.ai-analyze-btn[data-alert-id="1"]'));
    expect(screen.getByRole('button', { name: 'Analyzing...' })).toBeDisabled();

    resolveAnalysis({
      riskScore: 78,
      severity: 'High',
      threatType: '<img src=x onerror=alert(1)>',
      mitreTechnique: { id: 'T1110', name: 'Brute Force', confidence: 90 },
      reasoning: '<script>bad()</script>',
      recommendedActions: ['Inspect host', '<b>Reset password</b>'],
    });

    expect(await screen.findByRole('heading', { name: /AI Triage Assessment/ }))
      .toHaveTextContent('AI Triage Assessment — Alert #1');

    const modalBody = document.getElementById('modalBody');
    expect(modalBody).toHaveTextContent('<img src=x onerror=alert(1)>');
    expect(modalBody).toHaveTextContent('<script>bad()</script>');
    expect(modalBody).toHaveTextContent('T1110');
    expect(modalBody).toHaveTextContent('Brute Force');
    expect(modalBody).toHaveTextContent('78/100');
    expect(modalBody).toHaveTextContent('Inspect host');
    expect(modalBody).toHaveTextContent('<b>Reset password</b>');
    expect(modalBody.querySelector('img')).toBeNull();
    expect(modalBody.querySelector('script')).toBeNull();
    expect([...modalBody.querySelectorAll('b')].some((el) => el.textContent.includes('Reset password'))).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Escalate to Incident' }));

    await waitFor(() => expect(api.convertAlert).toHaveBeenCalledWith(1));
    expect(showToast).toHaveBeenCalledWith('Alert escalated', 'success');
    expect(screen.queryByRole('heading', { name: /AI Triage Assessment/ })).not.toBeInTheDocument();
  });

  test('shows AI analysis failures via toast', async () => {
    api.analyzeAlert.mockRejectedValue(new Error('Gemini down'));

    render(<AlertsList />);
    await screen.findByText('Low alert');

    fireEvent.click(document.querySelector('.ai-analyze-btn[data-alert-id="1"]'));

    await waitFor(() => expect(showToast).toHaveBeenCalledWith('AI Analysis failed: Gemini down', 'error'));
    expect(screen.queryByRole('heading', { name: /AI Triage Assessment/ })).not.toBeInTheDocument();
    await waitFor(() => expect(document.querySelector('.ai-analyze-btn[data-alert-id="1"]')).not.toBeDisabled());
  });

  test('shows API load errors', async () => {
    api.getAlerts.mockRejectedValue(new Error('Alerts unavailable'));

    render(<AlertsList />);

    expect(await screen.findByText('Alerts unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
  });
});
