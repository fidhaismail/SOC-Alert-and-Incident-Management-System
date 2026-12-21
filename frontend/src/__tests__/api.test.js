jest.mock('../auth.js', () => ({
  request: jest.fn(),
}));

const { request } = require('../auth.js');
const api = require('../api.js').default;

describe('frontend API module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test('login posts credentials, stores token, and returns response', async () => {
    request.mockResolvedValue({ token: 'new-token' });

    await expect(api.login('alice', 'Secret123!')).resolves.toEqual({ token: 'new-token' });

    expect(request).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ user_name: 'alice', password: 'Secret123!' }),
    });
    expect(localStorage.getItem('token')).toBe('new-token');
  });

  test('alert endpoints use the expected paths, methods, and payloads', async () => {
    request.mockResolvedValueOnce({ data: [{ alert_id: 1 }] });
    await expect(api.getAlerts()).resolves.toEqual([{ alert_id: 1 }]);
    expect(request).toHaveBeenLastCalledWith('/api/v1/alerts');

    request.mockResolvedValueOnce({});
    await expect(api.getAlerts()).resolves.toEqual([]);

    request.mockResolvedValueOnce({ data: { alert_id: 2 } });
    await expect(api.getAlertById(2)).resolves.toEqual({ alert_id: 2 });
    expect(request).toHaveBeenLastCalledWith('/api/v1/alerts/2');

    request.mockResolvedValueOnce({ data: null });
    await expect(api.getAlertById(3)).resolves.toBeNull();

    const payload = { description: 'Alert', severity: 'High', created_by: 4 };
    request.mockResolvedValueOnce({ message: 'created', data: { alert_id: 5 } });
    await expect(api.createAlert(payload)).resolves.toEqual({ message: 'created', data: { alert_id: 5 } });
    expect(request).toHaveBeenLastCalledWith('/api/v1/alerts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    request.mockResolvedValueOnce({ message: 'updated' });
    await api.updateAlertStatus(5, 'Closed');
    expect(request).toHaveBeenLastCalledWith('/api/v1/alerts/5/status', {
      method: 'PUT',
      body: JSON.stringify({ status: 'Closed' }),
    });

    request.mockResolvedValueOnce({ data: { incident_id: 9 } });
    await api.convertAlert(5);
    expect(request).toHaveBeenLastCalledWith('/api/v1/alerts/5/convert', { method: 'POST' });

    request.mockResolvedValueOnce({ message: 'linked' });
    await api.linkAlertIncident(5, 9);
    expect(request).toHaveBeenLastCalledWith('/api/v1/alerts/assign', {
      method: 'PUT',
      body: JSON.stringify({ alert_id: 5, incident_id: 9 }),
    });

    request.mockResolvedValueOnce({ data: { riskScore: 80 } });
    await expect(api.analyzeAlert(5)).resolves.toEqual({ riskScore: 80 });
    expect(request).toHaveBeenLastCalledWith('/api/ai/alerts/5/analyze', { method: 'POST' });
  });

  test('incident endpoints use expected paths and unwrap data', async () => {
    request.mockResolvedValueOnce({ data: [{ incident_id: 1 }] });
    await expect(api.getIncidents()).resolves.toEqual([{ incident_id: 1 }]);
    expect(request).toHaveBeenLastCalledWith('/api/v1/incidents');

    request.mockResolvedValueOnce({});
    await expect(api.getIncidents()).resolves.toEqual([]);

    request.mockResolvedValueOnce({ data: { incident_id: 1 } });
    await expect(api.getIncident(1)).resolves.toEqual({ incident_id: 1 });
    expect(request).toHaveBeenLastCalledWith('/api/v1/incidents/1');

    request.mockResolvedValueOnce({ data: null });
    await expect(api.getIncident(2)).resolves.toBeNull();

    request.mockResolvedValueOnce({ message: 'updated' });
    await api.updateIncidentStatus(1, 'Closed');
    expect(request).toHaveBeenLastCalledWith('/api/v1/incidents/1/status', {
      method: 'PUT',
      body: JSON.stringify({ status: 'Closed' }),
    });

    request.mockResolvedValueOnce({ message: 'assigned' });
    await api.assignAnalyst(1, 3);
    expect(request).toHaveBeenLastCalledWith('/api/assign', {
      method: 'POST',
      body: JSON.stringify({ incident_id: 1, analyst_id: 3 }),
    });

    request.mockResolvedValueOnce({ data: { summary: 'done' } });
    await expect(api.analyzeIncident(1)).resolves.toEqual({ summary: 'done' });
    expect(request).toHaveBeenLastCalledWith('/api/ai/incidents/1/analyze', { method: 'POST' });
  });

  test('asset, response, and user endpoints use expected paths and payloads', async () => {
    request.mockResolvedValueOnce([{ asset_id: 1 }]);
    await expect(api.getAssets()).resolves.toEqual([{ asset_id: 1 }]);
    expect(request).toHaveBeenLastCalledWith('/api/v1/assets');

    const assetPayload = { asset_name: 'Host', asset_type: 'VM', ip_address: '10.0.0.1', criticality: 'High' };
    request.mockResolvedValueOnce({ asset_id: 2 });
    await api.createAsset(assetPayload);
    expect(request).toHaveBeenLastCalledWith('/api/v1/assets', {
      method: 'POST',
      body: JSON.stringify(assetPayload),
    });

    request.mockResolvedValueOnce({ incident_id: 4, asset_id: 2 });
    await api.linkAssetIncident(4, 2);
    expect(request).toHaveBeenLastCalledWith('/api/v1/assets/link-incident', {
      method: 'POST',
      body: JSON.stringify({ incident_id: 4, asset_id: 2 }),
    });

    request.mockResolvedValueOnce([{ asset_id: 2 }]);
    await expect(api.getAssetsByIncident(4)).resolves.toEqual([{ asset_id: 2 }]);
    expect(request).toHaveBeenLastCalledWith('/api/v1/assets/incident/4');

    request.mockResolvedValueOnce([{ action_id: 1 }]);
    await expect(api.getResponses()).resolves.toEqual([{ action_id: 1 }]);
    expect(request).toHaveBeenLastCalledWith('/api/v1/responses');

    request.mockResolvedValueOnce(null);
    await expect(api.getResponses()).resolves.toEqual([]);

    request.mockResolvedValueOnce([{ action_id: 2 }]);
    await expect(api.getResponsesByIncident(4)).resolves.toEqual([{ action_id: 2 }]);
    expect(request).toHaveBeenLastCalledWith('/api/v1/responses/incident/4');

    request.mockResolvedValueOnce(null);
    await expect(api.getResponsesByIncident(5)).resolves.toEqual([]);

    const responsePayload = { incident_id: 4, action_type: 'ISOLATE', action_description: 'Isolated' };
    request.mockResolvedValueOnce({ action_id: 3 });
    await api.createResponse(responsePayload);
    expect(request).toHaveBeenLastCalledWith('/api/v1/responses', {
      method: 'POST',
      body: JSON.stringify(responsePayload),
    });

    request.mockResolvedValueOnce([{ user_id: 1 }]);
    await expect(api.getUsers()).resolves.toEqual([{ user_id: 1 }]);
    expect(request).toHaveBeenLastCalledWith('/users');

    request.mockResolvedValueOnce(null);
    await expect(api.getUsers()).resolves.toEqual([]);

    const createUserPayload = { user_name: 'u', email: 'u@example.test', password: 'p', role: 'Analyst' };
    request.mockResolvedValueOnce({ message: 'created' });
    await api.createUser(createUserPayload);
    expect(request).toHaveBeenLastCalledWith('/users', {
      method: 'POST',
      body: JSON.stringify(createUserPayload),
    });

    const updateUserPayload = { user_name: 'u2', email: 'u2@example.test', role: 'Manager' };
    request.mockResolvedValueOnce({ message: 'updated', user: { user_id: 1 } });
    await api.updateUser(1, updateUserPayload);
    expect(request).toHaveBeenLastCalledWith('/users/1', {
      method: 'PUT',
      body: JSON.stringify(updateUserPayload),
    });

    request.mockResolvedValueOnce({ message: 'deleted' });
    await api.deleteUser(1);
    expect(request).toHaveBeenLastCalledWith('/users/1', { method: 'DELETE' });

    request.mockResolvedValueOnce([{ user_id: 3, role: 'Analyst' }]);
    await expect(api.getAnalysts()).resolves.toEqual([{ user_id: 3, role: 'Analyst' }]);
    expect(request).toHaveBeenLastCalledWith('/users/analysts');

    request.mockResolvedValueOnce(null);
    await expect(api.getAnalysts()).resolves.toEqual([]);
  });

  test('propagates request errors', async () => {
    request.mockRejectedValueOnce(new Error('Access denied'));
    await expect(api.getUsers()).rejects.toThrow('Access denied');
  });
});
