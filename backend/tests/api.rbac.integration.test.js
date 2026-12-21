const request = require('supertest');
const app = require('../src/app');
const { resetDb, seedUsers, tokenFor, closeDb, pool } = require('./helpers/db');

describe('role-based access control API integration', () => {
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

  test('GET /users is Administrator-only', async () => {
    const admin = await request(app).get('/users').set('Authorization', adminToken);
    expect(admin.status).toBe(200);
    expect(Array.isArray(admin.body)).toBe(true);

    for (const token of [managerToken, analystToken]) {
      const res = await request(app).get('/users').set('Authorization', token);
      expect(res.status).toBe(403);
      expect(res.body).toEqual({ message: 'Access denied' });
    }

    const unauth = await request(app).get('/users');
    expect(unauth.status).toBe(401);
  });

  test('GET /users/analysts is available to every authenticated role', async () => {
    for (const token of [adminToken, managerToken, analystToken]) {
      const res = await request(app).get('/users/analysts').set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.every((u) => u.role === 'Analyst')).toBe(true);
    }
  });

  test('alert creation is Analyst-only', async () => {
    const payload = {
      description: 'RBAC alert',
      severity: 'High',
      created_by: users.analyst.user_id,
    };

    const analyst = await request(app)
      .post('/api/v1/alerts')
      .set('Authorization', analystToken)
      .send(payload);
    expect(analyst.status).toBe(201);

    for (const token of [adminToken, managerToken]) {
      const res = await request(app)
        .post('/api/v1/alerts')
        .set('Authorization', token)
        .send(payload);
      expect(res.status).toBe(403);
    }
  });

  test('all authenticated roles can read alerts and incidents', async () => {
    for (const token of [adminToken, managerToken, analystToken]) {
      const alerts = await request(app).get('/api/v1/alerts').set('Authorization', token);
      expect(alerts.status).toBe(200);
      expect(Array.isArray(alerts.body.data)).toBe(true);

      const incidents = await request(app).get('/api/v1/incidents').set('Authorization', token);
      expect(incidents.status).toBe(200);
      expect(Array.isArray(incidents.body.data)).toBe(true);
    }

    expect((await request(app).get('/api/v1/alerts')).status).toBe(401);
    expect((await request(app).get('/api/v1/incidents')).status).toBe(401);
  });

  test('asset and response creation are Analyst-only', async () => {
    const assetPayload = {
      asset_name: 'RBAC Server',
      asset_type: 'VM',
      ip_address: '10.0.0.9',
      criticality: 'High',
    };
    const analystAsset = await request(app)
      .post('/api/v1/assets')
      .set('Authorization', analystToken)
      .send(assetPayload);
    expect(analystAsset.status).toBe(201);

    for (const token of [adminToken, managerToken]) {
      const res = await request(app)
        .post('/api/v1/assets')
        .set('Authorization', token)
        .send(assetPayload);
      expect(res.status).toBe(403);
    }

    const incident = await pool.query(
      "INSERT INTO incident (title, incident_status, priority) VALUES ('RBAC incident', 'Open', 'High') RETURNING incident_id"
    );
    const responsePayload = {
      incident_id: incident.rows[0].incident_id,
      action_type: 'ISOLATE',
      action_description: 'Isolate host',
    };
    const analystResponse = await request(app)
      .post('/api/v1/responses')
      .set('Authorization', analystToken)
      .send(responsePayload);
    expect(analystResponse.status).toBe(201);

    for (const token of [adminToken, managerToken]) {
      const res = await request(app)
        .post('/api/v1/responses')
        .set('Authorization', token)
        .send(responsePayload);
      expect(res.status).toBe(403);
    }
  });

  test('alert conversion is Analyst-only', async () => {
    const alert = await pool.query(
      "INSERT INTO alert (alert_description, severity_level, status, created_by) VALUES ('Convert RBAC', 'Medium', 'New', $1) RETURNING alert_id",
      [users.analyst.user_id]
    );
    const alertId = alert.rows[0].alert_id;

    for (const token of [adminToken, managerToken]) {
      const res = await request(app)
        .post(`/api/v1/alerts/${alertId}/convert`)
        .set('Authorization', token);
      expect(res.status).toBe(403);
    }

    const analyst = await request(app)
      .post(`/api/v1/alerts/${alertId}/convert`)
      .set('Authorization', analystToken);
    expect(analyst.status).toBe(201);
  });

  test('alert and incident status routes are restricted to Analyst role', async () => {
    const alert = await pool.query(
      "INSERT INTO alert (alert_description, severity_level, status, created_by) VALUES ('Status RBAC', 'Low', 'New', $1) RETURNING alert_id",
      [users.analyst.user_id]
    );
    const incident = await pool.query(
      "INSERT INTO incident (title, incident_status, priority, assigned_analyst_id) VALUES ('Status RBAC', 'Open', 'Low', $1) RETURNING incident_id",
      [users.analyst.user_id]
    );

    for (const token of [managerToken, adminToken]) {
      const alertRes = await request(app)
        .put(`/api/v1/alerts/${alert.rows[0].alert_id}/status`)
        .set('Authorization', token)
        .send({ status: 'Closed' });
      expect(alertRes.status).toBe(403);

      const incRes = await request(app)
        .put(`/api/v1/incidents/${incident.rows[0].incident_id}/status`)
        .set('Authorization', token)
        .send({ status: 'Closed' });
      expect(incRes.status).toBe(403);
    }
  });
});
