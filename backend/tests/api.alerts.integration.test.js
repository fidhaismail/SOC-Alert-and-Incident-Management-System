const request = require('supertest');
const app = require('../src/app');
const { resetDb, seedUsers, tokenFor, closeDb, pool } = require('./helpers/db');

describe('alert API integration', () => {
  let users;
  let analystToken;
  let analyst2Token;

  beforeEach(async () => {
    await resetDb();
    users = await seedUsers();
    analystToken = tokenFor(users.analyst);
    analyst2Token = tokenFor(users.analyst2);
  });

  afterAll(closeDb);

  async function createAlertViaApi(overrides = {}) {
    return request(app)
      .post('/api/v1/alerts')
      .set('Authorization', analystToken)
      .send({
        description: 'Suspicious outbound traffic',
        severity: 'High',
        created_by: users.analyst.user_id,
        ...overrides,
      });
  }

  test('creates, retrieves, and lists alerts with audit logging', async () => {
    const created = await createAlertViaApi();
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      alert_description: 'Suspicious outbound traffic',
      severity_level: 'High',
      status: 'New',
      created_by: users.analyst.user_id,
    });

    const alertId = created.body.data.alert_id;
    const dbAlert = await pool.query('SELECT * FROM alert WHERE alert_id = $1', [alertId]);
    expect(dbAlert.rows).toHaveLength(1);

    const logs = await pool.query('SELECT * FROM log_entry WHERE action_type = $1', ['CREATE_ALERT']);
    expect(logs.rows).toHaveLength(1);

    const fetched = await request(app)
      .get(`/api/v1/alerts/${alertId}`)
      .set('Authorization', analystToken);
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.alert_id).toBe(alertId);

    const list = await request(app)
      .get('/api/v1/alerts')
      .set('Authorization', analystToken);
    expect(list.status).toBe(200);
    expect(list.body.data.map((a) => a.alert_id)).toContain(alertId);
  });

  test('returns validation errors for invalid alert creation input', async () => {
    const missingDescription = await createAlertViaApi({ description: '' });
    expect(missingDescription.status).toBe(400);
    expect(missingDescription.body.message).toMatch(/Missing required fields/);

    const missingSeverity = await createAlertViaApi({ severity: '' });
    expect(missingSeverity.status).toBe(400);

    const missingCreator = await createAlertViaApi({ created_by: undefined });
    expect(missingCreator.status).toBe(400);

    const invalidSeverity = await createAlertViaApi({ severity: 'Extreme' });
    expect(invalidSeverity.status).toBe(400);
    expect(invalidSeverity.body.message).toMatch(/severity_level/i);
  });

  test('returns 404 for missing alert', async () => {
    const res = await request(app)
      .get('/api/v1/alerts/99999')
      .set('Authorization', analystToken);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Alert not found' });
  });

  test('updates alert status for creator and enforces ownership and validation', async () => {
    const created = await createAlertViaApi();
    const alertId = created.body.data.alert_id;

    const invalidStatus = await request(app)
      .put(`/api/v1/alerts/${alertId}/status`)
      .set('Authorization', analystToken)
      .send({ status: 'Bogus' });
    expect(invalidStatus.status).toBe(400);

    const missingStatus = await request(app)
      .put(`/api/v1/alerts/${alertId}/status`)
      .set('Authorization', analystToken)
      .send({});
    expect(missingStatus.status).toBe(400);

    const otherAnalyst = await request(app)
      .put(`/api/v1/alerts/${alertId}/status`)
      .set('Authorization', analyst2Token)
      .send({ status: 'In Progress' });
    expect(otherAnalyst.status).toBe(403);

    const updated = await request(app)
      .put(`/api/v1/alerts/${alertId}/status`)
      .set('Authorization', analystToken)
      .send({ status: 'In Progress' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe('In Progress');

    const log = await pool.query(
      'SELECT * FROM log_entry WHERE action_type = $1 AND user_id = $2',
      ['UPDATE_ALERT_STATUS', users.analyst.user_id]
    );
    expect(log.rows).toHaveLength(1);
    expect(log.rows[0].description).toContain('New to In Progress');

    const missingAlert = await request(app)
      .put('/api/v1/alerts/99999/status')
      .set('Authorization', analystToken)
      .send({ status: 'Closed' });
    expect(missingAlert.status).toBe(404);
  });

  test('allows assigned analyst to update an alert linked to their incident', async () => {
    const created = await createAlertViaApi();
    const alertId = created.body.data.alert_id;
    const incident = await pool.query(
      "INSERT INTO incident (title, incident_status, priority, assigned_analyst_id) VALUES ('Assigned incident', 'Open', 'High', $1) RETURNING incident_id",
      [users.analyst2.user_id]
    );
    await pool.query('UPDATE alert SET incident_id = $1 WHERE alert_id = $2', [incident.rows[0].incident_id, alertId]);

    const res = await request(app)
      .put(`/api/v1/alerts/${alertId}/status`)
      .set('Authorization', analyst2Token)
      .send({ status: 'Closed' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Closed');
  });

  test('links an alert to an incident and validates required ids', async () => {
    const created = await createAlertViaApi();
    const alertId = created.body.data.alert_id;
    const incident = await pool.query(
      "INSERT INTO incident (title, incident_status, priority) VALUES ('Link target', 'Open', 'Medium') RETURNING incident_id"
    );
    const incidentId = incident.rows[0].incident_id;

    const missing = await request(app)
      .put('/api/v1/alerts/assign')
      .set('Authorization', analystToken)
      .send({ alert_id: alertId });
    expect(missing.status).toBe(400);

    const notFound = await request(app)
      .put('/api/v1/alerts/assign')
      .set('Authorization', analystToken)
      .send({ alert_id: 99999, incident_id: incidentId });
    expect(notFound.status).toBe(404);

    const linked = await request(app)
      .put('/api/v1/alerts/assign')
      .set('Authorization', analystToken)
      .send({ alert_id: alertId, incident_id: incidentId });
    expect(linked.status).toBe(200);

    const dbAlert = await pool.query('SELECT incident_id FROM alert WHERE alert_id = $1', [alertId]);
    expect(dbAlert.rows[0].incident_id).toBe(incidentId);
  });

  test('converts an alert into an incident and links it back', async () => {
    const created = await createAlertViaApi({ description: 'Convert me', severity: 'Critical' });
    const alertId = created.body.data.alert_id;

    const converted = await request(app)
      .post(`/api/v1/alerts/${alertId}/convert`)
      .set('Authorization', analystToken);
    expect(converted.status).toBe(201);
    expect(converted.body.data).toMatchObject({
      title: 'Convert me',
      priority: 'Critical',
      incident_status: 'Open',
    });

    const incidentId = converted.body.data.incident_id;
    const dbAlert = await pool.query('SELECT incident_id FROM alert WHERE alert_id = $1', [alertId]);
    expect(dbAlert.rows[0].incident_id).toBe(incidentId);

    const log = await pool.query(
      "SELECT * FROM log_entry WHERE action_type = 'CREATE_INCIDENT' AND incident_id = $1",
      [incidentId]
    );
    expect(log.rows).toHaveLength(1);

    const missing = await request(app)
      .post('/api/v1/alerts/99999/convert')
      .set('Authorization', analystToken);
    expect(missing.status).toBe(404);
  });

  test('DELETE alert is not implemented and leaves the alert intact', async () => {
    const created = await createAlertViaApi();
    const alertId = created.body.data.alert_id;

    const res = await request(app)
      .delete(`/api/v1/alerts/${alertId}`)
      .set('Authorization', analystToken);
    expect(res.status).toBe(404);

    const dbAlert = await pool.query('SELECT alert_id FROM alert WHERE alert_id = $1', [alertId]);
    expect(dbAlert.rows).toHaveLength(1);
  });
});
