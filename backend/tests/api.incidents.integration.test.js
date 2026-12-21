const request = require('supertest');
const app = require('../src/app');
const { resetDb, seedUsers, tokenFor, closeDb, pool } = require('./helpers/db');

describe('incident and assignment API integration', () => {
  let users;
  let adminToken;
  let managerToken;
  let analystToken;

  beforeEach(async () => {
    await resetDb();
    users = await seedUsers();
    adminToken = tokenFor(users.admin);
    managerToken = tokenFor(users.manager);
    analystToken = tokenFor(users.analyst);
  });

  afterAll(closeDb);

  async function insertIncident(overrides = {}) {
    const values = {
      title: 'Suspicious lateral movement',
      incident_status: 'Open',
      priority: 'High',
      assigned_analyst_id: null,
      ...overrides,
    };
    const result = await pool.query(
      `INSERT INTO incident (title, incident_status, priority, assigned_analyst_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [values.title, values.incident_status, values.priority, values.assigned_analyst_id]
    );
    return result.rows[0];
  }

  test('lists, retrieves, and returns 404 for missing incidents', async () => {
    const incident = await insertIncident({ assigned_analyst_id: users.analyst.user_id });

    const list = await request(app).get('/api/v1/incidents').set('Authorization', analystToken);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].incident_id).toBe(incident.incident_id);

    const detail = await request(app)
      .get(`/api/v1/incidents/${incident.incident_id}`)
      .set('Authorization', analystToken);
    expect(detail.status).toBe(200);
    expect(detail.body.data.assigned_analyst_name).toBe('test_analyst');

    const missing = await request(app)
      .get('/api/v1/incidents/99999')
      .set('Authorization', analystToken);
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ message: 'Incident not found' });
  });

  test('creates an incident through alert conversion', async () => {
    const alert = await pool.query(
      "INSERT INTO alert (alert_description, severity_level, status, created_by) VALUES ('Conversion alert', 'Medium', 'New', $1) RETURNING alert_id",
      [users.analyst.user_id]
    );
    const res = await request(app)
      .post(`/api/v1/alerts/${alert.rows[0].alert_id}/convert`)
      .set('Authorization', analystToken);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      title: 'Conversion alert',
      priority: 'Medium',
      incident_status: 'Open',
    });
  });

  test('direct POST /api/v1/incidents is not implemented', async () => {
    const res = await request(app)
      .post('/api/v1/incidents')
      .set('Authorization', analystToken)
      .send({ title: 'Not supported', priority: 'High' });
    expect(res.status).toBe(404);
  });

  test('Manager assigns an analyst and duplicate/invalid assignments are rejected', async () => {
    const incident = await insertIncident();

    const res = await request(app)
      .post('/api/assign')
      .set('Authorization', managerToken)
      .send({ incident_id: incident.incident_id, analyst_id: users.analyst.user_id });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Analyst assigned successfully' });

    const dbIncident = await pool.query(
      'SELECT assigned_analyst_id FROM incident WHERE incident_id = $1',
      [incident.incident_id]
    );
    expect(dbIncident.rows[0].assigned_analyst_id).toBe(users.analyst.user_id);
    const logs = await pool.query("SELECT * FROM log_entry WHERE action_type = 'ASSIGN'");
    expect(logs.rows).toHaveLength(1);

    const duplicate = await request(app)
      .post('/api/assign')
      .set('Authorization', managerToken)
      .send({ incident_id: incident.incident_id, analyst_id: users.analyst2.user_id });
    expect(duplicate.status).toBe(400);
    expect(duplicate.body.message).toBe('Already assigned');

    const missingIncident = await request(app)
      .post('/api/assign')
      .set('Authorization', managerToken)
      .send({ incident_id: 99999, analyst_id: users.analyst.user_id });
    expect(missingIncident.status).toBe(404);

    const nonAnalyst = await request(app)
      .post('/api/assign')
      .set('Authorization', managerToken)
      .send({ incident_id: (await insertIncident()).incident_id, analyst_id: users.manager.user_id });
    expect(nonAnalyst.status).toBe(400);
    expect(nonAnalyst.body.message).toBe('Analyst not found');
  });

  test('only Manager can call assignment endpoint', async () => {
    const incident = await insertIncident();
    for (const token of [adminToken, analystToken]) {
      const res = await request(app)
        .post('/api/assign')
        .set('Authorization', token)
        .send({ incident_id: incident.incident_id, analyst_id: users.analyst.user_id });
      expect(res.status).toBe(403);
    }
  });

  test('status updates enforce assigned Analyst and valid statuses', async () => {
    const assigned = await insertIncident({
      title: 'Assigned incident',
      assigned_analyst_id: users.analyst.user_id,
    });
    const unassigned = await insertIncident({ title: 'Unassigned incident' });

    const invalidStatus = await request(app)
      .put(`/api/v1/incidents/${assigned.incident_id}/status`)
      .set('Authorization', analystToken)
      .send({ status: 'Bogus' });
    expect(invalidStatus.status).toBe(400);

    const missingStatus = await request(app)
      .put(`/api/v1/incidents/${assigned.incident_id}/status`)
      .set('Authorization', analystToken)
      .send({});
    expect(missingStatus.status).toBe(400);

    const otherAnalyst = await request(app)
      .put(`/api/v1/incidents/${assigned.incident_id}/status`)
      .set('Authorization', tokenFor(users.analyst2))
      .send({ status: 'In Progress' });
    expect(otherAnalyst.status).toBe(403);

    const unassignedUpdate = await request(app)
      .put(`/api/v1/incidents/${unassigned.incident_id}/status`)
      .set('Authorization', analystToken)
      .send({ status: 'In Progress' });
    expect(unassignedUpdate.status).toBe(403);

    const updated = await request(app)
      .put(`/api/v1/incidents/${assigned.incident_id}/status`)
      .set('Authorization', analystToken)
      .send({ status: 'In Progress' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.incident_status).toBe('In Progress');

    const dbIncident = await pool.query(
      'SELECT incident_status FROM incident WHERE incident_id = $1',
      [assigned.incident_id]
    );
    expect(dbIncident.rows[0].incident_status).toBe('In Progress');

    const logs = await pool.query(
      "SELECT * FROM log_entry WHERE action_type = 'UPDATE_INCIDENT_STATUS' AND incident_id = $1",
      [assigned.incident_id]
    );
    expect(logs.rows).toHaveLength(1);

    const missingIncident = await request(app)
      .put('/api/v1/incidents/99999/status')
      .set('Authorization', analystToken)
      .send({ status: 'Closed' });
    expect(missingIncident.status).toBe(404);
  });
});
