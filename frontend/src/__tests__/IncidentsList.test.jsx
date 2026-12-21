import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import IncidentsList from '../pages/IncidentsList.jsx';
import { showToast } from '../utils/toast.js';

jest.mock('../api.js', () => ({
  __esModule: true,
  default: {
    getIncidents: jest.fn(),
    getAssets: jest.fn(),
    getAnalysts: jest.fn(),
    getIncident: jest.fn(),
    getResponsesByIncident: jest.fn(),
    getAssetsByIncident: jest.fn(),
    updateIncidentStatus: jest.fn(),
    assignAnalyst: jest.fn(),
    linkAssetIncident: jest.fn(),
    createResponse: jest.fn(),
    analyzeIncident: jest.fn(),
  },
}));
jest.mock('../contexts/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../utils/toast.js', () => ({ showToast: jest.fn() }));

const api = require('../api.js').default;
const { useAuth } = require('../contexts/AuthContext.jsx');

const incidents = [
  { incident_id: 1, title: 'Phishing campaign', priority: 'Medium', incident_status: 'Open', assigned_analyst_name: null },
  { incident_id: 2, title: 'Ransomware outbreak', priority: 'Critical', incident_status: 'In Progress', assigned_analyst_name: 'analyst1' },
];
const assets = [{ asset_id: 3, asset_name: 'DB Server', asset_type: 'Database', criticality: 'High' }];
const analysts = [{ user_id: 5, user_name: 'analyst1', role: 'Analyst' }];

function setupAuth(role = 'Analyst') {
  useAuth.mockReturnValue({
    user: { user_id: role === 'Manager' ? 2 : 3, role },
    requireAuth: jest.fn(() => true),
    requireRole: jest.fn((roles) => roles.includes(role)),
  });
}

describe('IncidentsList page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.values(api).forEach((fn) => fn.mockReset());
    setupAuth();
    api.getIncidents.mockResolvedValue(incidents);
    api.getAssets.mockResolvedValue(assets);
    api.getAnalysts.mockResolvedValue(analysts);
    api.getIncident.mockResolvedValue({
      incident_id: 2,
      title: 'Ransomware outbreak',
      incident_status: 'In Progress',
      priority: 'Critical',
      assigned_analyst_id: 5,
      assigned_analyst_name: 'analyst1',
    });
    api.getResponsesByIncident.mockResolvedValue([
      { action_type: 'ISOLATE', action_description: 'Isolated host' },
    ]);
    api.getAssetsByIncident.mockResolvedValue([{ asset_name: 'DB Server' }]);
    api.updateIncidentStatus.mockResolvedValue({});
    api.assignAnalyst.mockResolvedValue({ message: 'Analyst assigned successfully' });
    api.linkAssetIncident.mockResolvedValue({ incident_id: 1, asset_id: 3 });
    api.createResponse.mockResolvedValue({ action_id: 1 });
  });

  test('shows loading, renders sorted incidents, filters, and hides Manager controls from Analysts', async () => {
    let resolveIncidents;
    api.getIncidents.mockReturnValue(new Promise((resolve) => { resolveIncidents = resolve; }));

    render(<IncidentsList />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    resolveIncidents(incidents);
    expect(await screen.findByText('Phishing campaign')).toBeInTheDocument();
    expect(screen.getAllByRole('row').map((row) => row.textContent).join(' ')).toMatch(/Ransomware outbreak.*Phishing campaign/);
    expect(document.querySelector('[data-role="Manager"]')).toBeNull();

    fireEvent.change(screen.getByPlaceholderText('Search incidents'), { target: { value: 'phishing' } });
    expect(screen.getByText('Phishing campaign')).toBeInTheDocument();
    expect(screen.queryByText('Ransomware outbreak')).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Search incidents'), { target: { value: '' } });
    fireEvent.change(document.getElementById('pri'), { target: { value: 'Critical' } });
    expect(screen.getByText('Ransomware outbreak')).toBeInTheDocument();
    expect(screen.queryByText('Phishing campaign')).not.toBeInTheDocument();

    fireEvent.change(document.getElementById('pri'), { target: { value: '' } });
    fireEvent.change(document.getElementById('st'), { target: { value: 'Open' } });
    expect(screen.getByText('Phishing campaign')).toBeInTheDocument();
    expect(screen.queryByText('Ransomware outbreak')).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Search incidents'), { target: { value: 'no-match' } });
    expect(screen.getByText('No incidents found')).toBeInTheDocument();
  });

  test('views incident detail, refreshes it after status update, and shows detail errors', async () => {
    render(<IncidentsList />);
    await screen.findByText('Ransomware outbreak');

    fireEvent.click(document.querySelector('.view-btn[data-incident-id="2"]'));

    await waitFor(() => expect(api.getIncident).toHaveBeenCalledWith(2));
    expect(api.getResponsesByIncident).toHaveBeenCalledWith(2);
    expect(api.getAssetsByIncident).toHaveBeenCalledWith(2);
    await waitFor(() => expect(document.getElementById('detail').textContent).toContain('Ransomware outbreak'));
    expect(document.getElementById('detail')).toHaveTextContent('DB Server');
    expect(document.getElementById('detail')).toHaveTextContent('Isolated host');
    expect(document.getElementById('detail')).toHaveTextContent('analyst1');
    expect(document.getElementById('aiIncidentBtn').style.display).toBe('inline-block');

    fireEvent.change(document.getElementById('detailStatus'), { target: { value: 'Closed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Status' }));

    await waitFor(() => expect(api.updateIncidentStatus).toHaveBeenCalledWith(2, 'Closed'));
    await waitFor(() => expect(api.getIncident).toHaveBeenCalledTimes(2));
    expect(showToast).toHaveBeenCalledWith('Incident status updated', 'success');

    api.getIncident.mockRejectedValueOnce(new Error('Detail unavailable'));
    fireEvent.click(document.querySelector('.view-btn[data-incident-id="2"]'));
    await waitFor(() => expect(document.getElementById('detail').textContent).toBe('Detail unavailable'));
  });

  test('updates incident status from the row select and handles errors with reload', async () => {
    render(<IncidentsList />);
    await screen.findByText('Ransomware outbreak');

    fireEvent.change(screen.getByLabelText('Update status for incident 2'), { target: { value: 'Resolved' } });
    await waitFor(() => expect(api.updateIncidentStatus).toHaveBeenCalledWith(2, 'Resolved'));
    await waitFor(() => expect(api.getIncidents).toHaveBeenCalledTimes(2));
    expect(showToast).toHaveBeenCalledWith('Incident status updated', 'success');

    api.updateIncidentStatus.mockRejectedValueOnce(new Error('Status denied'));
    fireEvent.change(screen.getByLabelText('Update status for incident 2'), { target: { value: 'Closed' } });

    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Status denied', 'error'));
    await waitFor(() => expect(api.getIncidents).toHaveBeenCalledTimes(3));
  });

  test('Manager can assign analysts with preselected valid options', async () => {
    setupAuth('Manager');
    render(<IncidentsList />);
    await screen.findByText('Ransomware outbreak');

    expect(document.querySelector('[data-role="Manager"]')).not.toBeNull();
    expect(document.getElementById('assignIncident').value).toBe('1');
    expect(document.getElementById('assignAnalyst').value).toBe('5');

    fireEvent.click(screen.getByRole('button', { name: 'Assign Analyst (Manager)' }));

    await waitFor(() => expect(api.assignAnalyst).toHaveBeenCalledWith(1, 5));
    expect(showToast).toHaveBeenCalledWith('Analyst assigned', 'success');
    await waitFor(() => expect(api.getIncidents).toHaveBeenCalledTimes(2));
  });

  test('Manager assignment and asset linking validate missing selections', async () => {
    setupAuth('Manager');
    api.getIncidents.mockResolvedValue([]);
    api.getAssets.mockResolvedValue([]);
    api.getAnalysts.mockResolvedValue([]);

    render(<IncidentsList />);
    await screen.findByText('No incidents found');

    fireEvent.click(screen.getByRole('button', { name: 'Assign Analyst (Manager)' }));
    expect(showToast).toHaveBeenCalledWith('Select an incident and analyst', 'error');
    expect(api.assignAnalyst).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Link Asset' }));
    expect(showToast).toHaveBeenCalledWith('Select an incident and asset', 'error');
    expect(api.linkAssetIncident).not.toHaveBeenCalled();
  });

  test('links assets and validates/creates response actions', async () => {
    render(<IncidentsList />);
    await screen.findByText('Ransomware outbreak');

    expect(document.getElementById('assetIncident').value).toBe('1');
    expect(document.getElementById('assetSelect').value).toBe('3');
    expect(document.getElementById('respIncident').value).toBe('1');

    fireEvent.click(screen.getByRole('button', { name: 'Link Asset' }));
    await waitFor(() => expect(api.linkAssetIncident).toHaveBeenCalledWith(1, 3));
    expect(showToast).toHaveBeenCalledWith('Asset linked', 'success');

    fireEvent.click(screen.getByRole('button', { name: 'Add Response' }));
    expect(showToast).toHaveBeenCalledWith('Fill response fields', 'error');
    expect(api.createResponse).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText('Action type'), { target: { value: '  SCAN  ' } });
    fireEvent.change(screen.getByPlaceholderText('Action description'), { target: { value: '  Scan host  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Response' }));

    await waitFor(() => expect(api.createResponse).toHaveBeenCalledWith({
      incident_id: 1,
      action_type: 'SCAN',
      action_description: 'Scan host',
    }));
    expect(showToast).toHaveBeenCalledWith('Response added', 'success');
    expect(screen.getByPlaceholderText('Action type').value).toBe('');
    expect(screen.getByPlaceholderText('Action description').value).toBe('');
  });

  test('reports link asset and response creation errors via toast', async () => {
    api.linkAssetIncident.mockRejectedValue(new Error('Link failed'));
    api.createResponse.mockRejectedValue(new Error('Response failed'));
    render(<IncidentsList />);
    await screen.findByText('Ransomware outbreak');

    fireEvent.click(screen.getByRole('button', { name: 'Link Asset' }));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Link failed', 'error'));

    fireEvent.change(screen.getByPlaceholderText('Action type'), { target: { value: 'BLOCK' } });
    fireEvent.change(screen.getByPlaceholderText('Action description'), { target: { value: 'Block IP' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Response' }));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Response failed', 'error'));
  });

  test('runs AI incident analysis, escapes output, closes modal, and reports failures', async () => {
    let resolveAnalysis;
    api.analyzeIncident.mockReturnValue(new Promise((resolve) => { resolveAnalysis = resolve; }));

    render(<IncidentsList />);
    await screen.findByText('Ransomware outbreak');
    fireEvent.click(document.querySelector('.view-btn[data-incident-id="2"]'));
    await waitFor(() => expect(document.getElementById('aiIncidentBtn').style.display).toBe('inline-block'));

    fireEvent.click(screen.getByRole('button', { name: /AI Incident Analysis/ }));
    expect(screen.getByRole('button', { name: 'Analyzing Incident...' })).toBeDisabled();

    resolveAnalysis({
      summary: '<img src=x onerror=alert(1)> Lateral movement',
      threatAssessment: 'High risk',
      keyIndicators: ['Indicator A'],
      mitreTechniques: [
        { id: 'N/A', name: 'Insufficient evidence', confidence: 0 },
        { id: 'T1059', name: 'Command and Scripting Interpreter', confidence: 85 },
      ],
      investigationSteps: ['Isolate host'],
      recommendedResponse: ['Block IP'],
    });

    expect(await screen.findByRole('heading', { name: /AI Incident Intelligence/ }))
      .toHaveTextContent('AI Incident Intelligence — Incident #2');
    const modalBody = document.getElementById('incidentModalBody');
    expect(modalBody).toHaveTextContent('<img src=x onerror=alert(1)> Lateral movement');
    expect(modalBody.querySelector('img')).toBeNull();
    expect(modalBody).toHaveTextContent('Insufficient evidence for specific mapping');
    expect(modalBody).toHaveTextContent('T1059');
    expect(modalBody).toHaveTextContent('Command and Scripting Interpreter');
    expect(modalBody).toHaveTextContent('85% confidence');
    expect(modalBody).toHaveTextContent('Isolate host');
    expect(modalBody).toHaveTextContent('Block IP');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('heading', { name: /AI Incident Intelligence/ })).not.toBeInTheDocument();

    api.analyzeIncident.mockRejectedValueOnce(new Error('Upstream error'));
    fireEvent.click(screen.getByRole('button', { name: /AI Incident Analysis/ }));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Incident analysis failed: Upstream error', 'error'));
    expect(screen.queryByRole('heading', { name: /AI Incident Intelligence/ })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: /AI Incident Analysis/ })).not.toBeDisabled());
  });

  test('shows API load errors and tolerates analyst list failure', async () => {
    api.getIncidents.mockRejectedValue(new Error('Incidents unavailable'));

    const { unmount } = render(<IncidentsList />);
    expect(await screen.findByText('Incidents unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    unmount();

    api.getIncidents.mockResolvedValue(incidents);
    api.getAnalysts.mockRejectedValue(new Error('analysts unavailable'));
    render(<IncidentsList />);
    expect(await screen.findByText('Ransomware outbreak')).toBeInTheDocument();
    expect(screen.queryByText('analysts unavailable')).not.toBeInTheDocument();
  });
});
