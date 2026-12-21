const request = require('supertest');
const app = require('../src/app');
const { resetDb, seedUsers, tokenFor, closeDb, pool } = require('./helpers/db');

describe('response API integration', () => {
  let users;
  let analystToken;
  let managerToken;

  beforeEach(async () => {
    await resetDb();
    users = await seedUsers();
    analystToken = tokenFor(users.analyst);
    managerToken = tokenFor(users.manager);
  });

  afterAll(closeDb);

  test('requires authentication to list responses', async () => {
    const res = await request(app).get('/api/v1/responses');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ message: 'No token provided' });
  });

  test('creates a response action and lists/filters by incident', async () => {
    const incident = await pool.query(
      "INSERT INTO incident (title, incident_status, priority) VALUES ('Response incident', 'Open', 'High') RETURNING incident_id"
    );
    const incidentId = incident.rows[0].incident_id;

    const created = await request(app)
      .post('/api/v1/responses')
      .set('Authorization', analystToken)
      .send({
        incident_id: incidentId,
        action_type: 'ISOLATE',
        action_description: 'Isolated affected host',
      });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      incident_id: incidentId,
      action_type: 'ISOLATE',
      action_description: 'Isolated affected host',
    });

    const all = await request(app).get('/api/v1/responses').set('Authorization', analystToken);
    expect(all.status).toBe(200);
    expect(all.body.map((r) => r.action_id)).toContain(created.body.action_id);

    const byIncident = await request(app)
      .get(`/api/v1/responses/incident/${incidentId}`)
      .set('Authorization', analystToken);
    expect(byIncident.status).toBe(200);
    expect(byIncident.body).toHaveLength(1);

    const empty = await request(app)
      .get('/api/v1/responses/incident/99999')
      .set('Authorization', analystToken);
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual([]);
  });

  test('validates required response fields and role restrictions', async () => {
    const incident = await pool.query(
      "INSERT INTO incident (title, incident_status, priority) VALUES ('Validation incident', 'Open', 'Low') RETURNING incident_id"
    );
    const payload = {
      incident_id: incident.rows[0].incident_id,
      action_type: 'BLOCK',
      action_description: 'Blocked IP',
    };

    const missing = await request(app)
      .post('/api/v1/responses')
      .set('Authorization', analystToken)
      .send({ incident_id: payload.incident_id });
    expect(missing.status).toBe(400);
    expect(missing.body.message).toMatch(/incident_id, action_type, and action_description are required/);

    const forbidden = await request(app)
      .post('/api/v1/responses')
      .set('Authorization', managerToken)
      .send(payload);
    expect(forbidden.status).toBe(403);

    const unauth = await request(app).post('/api/v1/responses').send(payload);
    expect(unauth.status).toBe(401);
  });
});
