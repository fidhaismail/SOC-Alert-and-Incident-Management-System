const request = require('supertest');
const app = require('../src/app');
const { resetDb, seedUsers, tokenFor, closeDb, pool } = require('./helpers/db');

const validTriage = {
  riskScore: 78,
  severity: 'HIGH',
  threatType: 'Suspicious PowerShell',
  mitreTechnique: { id: 'T1059.001', name: 'PowerShell', confidence: 90 },
  reasoning: 'Encoded PowerShell command observed in alert.',
  recommendedActions: ['Inspect host process tree', 'Isolate host if confirmed'],
};

const validIncident = {
  summary: 'Lateral movement detected.',
  threatAssessment: 'High risk of further compromise.',
  keyIndicators: ['PowerShell execution', 'Suspicious login'],
  mitreTechniques: [{ id: 'T1059', name: 'Command and Scripting Interpreter', confidence: 85 }],
  investigationSteps: ['Review endpoint logs', 'Isolate affected host'],
  recommendedResponse: ['Contain host', 'Reset credentials'],
};

function geminiEnvelope(text) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
  };
}

describe('AI API integration', () => {
  const originalFetch = global.fetch;
  let users;
  let analystToken;
  let incidentId;
  let alertId;

  beforeEach(async () => {
    await resetDb();
    users = await seedUsers();
    analystToken = tokenFor(users.analyst);

    const incident = await pool.query(
      "INSERT INTO incident (title, incident_status, priority, assigned_analyst_id) VALUES ('AI incident', 'Open', 'High', $1) RETURNING incident_id",
      [users.analyst.user_id]
    );
    incidentId = incident.rows[0].incident_id;

    const alert = await pool.query(
      "INSERT INTO alert (alert_description, severity_level, status, created_by, incident_id) VALUES ('Encoded PowerShell', 'High', 'New', $1, $2) RETURNING alert_id",
      [users.analyst.user_id, incidentId]
    );
    alertId = alert.rows[0].alert_id;

    const asset = await pool.query(
      "INSERT INTO asset (asset_name, asset_type, ip_address, criticality) VALUES ('AI Host', 'Workstation', '10.0.0.30', 'High') RETURNING asset_id"
    );
    await pool.query(
      'INSERT INTO incident_asset (incident_id, asset_id) VALUES ($1, $2)',
      [incidentId, asset.rows[0].asset_id]
    );
    await pool.query(
      "INSERT INTO response_action (incident_id, action_type, action_description) VALUES ($1, 'COLLECT_LOGS', 'Collected endpoint logs')",
      [incidentId]
    );

    process.env.GEMINI_API_KEY = 'jest-test-gemini-key';
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  afterAll(closeDb);

  test('requires authentication and validates ids', async () => {
    const unauth = await request(app).post(`/api/ai/alerts/${alertId}/analyze`);
    expect(unauth.status).toBe(401);

    for (const [path, message] of [
      ['/api/ai/alerts/abc/analyze', 'Invalid alert ID'],
      ['/api/ai/alerts/0/analyze', 'Invalid alert ID'],
      ['/api/ai/incidents/abc/analyze', 'Invalid incident ID'],
    ]) {
      const res = await request(app)
        .post(path)
        .set('Authorization', analystToken);
      expect(res.status).toBe(400);
      expect(res.body.message).toBe(message);
    }
  });

  test('returns 404 for missing alert and incident', async () => {
    const missingAlert = await request(app)
      .post('/api/ai/alerts/99999/analyze')
      .set('Authorization', analystToken);
    expect(missingAlert.status).toBe(404);
    expect(missingAlert.body).toEqual({ message: 'Alert not found' });

    const missingIncident = await request(app)
      .post('/api/ai/incidents/99999/analyze')
      .set('Authorization', analystToken);
    expect(missingIncident.status).toBe(404);
    expect(missingIncident.body).toEqual({ message: 'Incident not found' });
  });

  test('analyzes an alert with mocked Gemini and writes an audit log', async () => {
    global.fetch.mockResolvedValueOnce(geminiEnvelope(JSON.stringify(validTriage)));

    const res = await request(app)
      .post(`/api/ai/alerts/${alertId}/analyze`)
      .set('Authorization', analystToken);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Alert analyzed successfully');
    expect(res.body.data).toMatchObject({
      riskScore: 78,
      severity: 'HIGH',
      threatType: 'Suspicious PowerShell',
    });

    const logs = await pool.query(
      "SELECT * FROM log_entry WHERE action_type = 'AI_ANALYZE_ALERT' AND incident_id = $1",
      [incidentId]
    );
    expect(logs.rows).toHaveLength(1);
  });

  test('analyzes an incident with related alerts, assets, and responses', async () => {
    global.fetch.mockResolvedValueOnce(geminiEnvelope(JSON.stringify(validIncident)));

    const res = await request(app)
      .post(`/api/ai/incidents/${incidentId}/analyze`)
      .set('Authorization', analystToken);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Incident analyzed successfully');
    expect(res.body.data.summary).toBe('Lateral movement detected.');

    const prompt = JSON.parse(global.fetch.mock.calls[0][1].body).contents[0].parts[0].text;
    expect(prompt).toContain('AI incident');
    expect(prompt).toContain('Encoded PowerShell');
    expect(prompt).toContain('AI Host');
    expect(prompt).toContain('Collected endpoint logs');

    const logs = await pool.query(
      "SELECT * FROM log_entry WHERE action_type = 'AI_ANALYZE_INCIDENT' AND incident_id = $1",
      [incidentId]
    );
    expect(logs.rows).toHaveLength(1);
  });

  test('returns 502 when Gemini errors or returns invalid analysis', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: { message: 'upstream unavailable' } }),
    });
    const upstream = await request(app)
      .post(`/api/ai/alerts/${alertId}/analyze`)
      .set('Authorization', analystToken);
    expect(upstream.status).toBe(502);
    expect(upstream.body.message).toMatch(/Gemini API error \(500\): upstream unavailable/);

    global.fetch.mockResolvedValueOnce(geminiEnvelope(JSON.stringify({ ...validTriage, severity: 'NOPE' })));
    const invalid = await request(app)
      .post(`/api/ai/alerts/${alertId}/analyze`)
      .set('Authorization', analystToken);
    expect(invalid.status).toBe(502);
    expect(invalid.body.message).toMatch(/Invalid AI response/);
  });
});
