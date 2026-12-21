const request = require('supertest');
const app = require('../src/app');
const { resetDb, seedUsers, tokenFor, closeDb, pool } = require('./helpers/db');

describe('asset API integration', () => {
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

  test('lists assets and creates an asset as Analyst', async () => {
    const created = await request(app)
      .post('/api/v1/assets')
      .set('Authorization', analystToken)
      .send({
        asset_name: 'Web Server',
        asset_type: 'VM',
        ip_address: '10.0.0.10',
        criticality: 'High',
      });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      asset_name: 'Web Server',
      asset_type: 'VM',
      ip_address: '10.0.0.10',
      criticality: 'High',
    });

    const list = await request(app).get('/api/v1/assets').set('Authorization', analystToken);
    expect(list.status).toBe(200);
    expect(list.body.map((a) => a.asset_id)).toContain(created.body.asset_id);
  });

  test('validates required asset fields and roles', async () => {
    const missing = await request(app)
      .post('/api/v1/assets')
      .set('Authorization', analystToken)
      .send({ asset_name: 'Incomplete' });
    expect(missing.status).toBe(400);
    expect(missing.body.message).toMatch(/asset_name, asset_type and criticality are required/);

    const forbidden = await request(app)
      .post('/api/v1/assets')
      .set('Authorization', managerToken)
      .send({ asset_name: 'A', asset_type: 'VM', criticality: 'Low' });
    expect(forbidden.status).toBe(403);

    const unauth = await request(app)
      .post('/api/v1/assets')
      .send({ asset_name: 'A', asset_type: 'VM', criticality: 'Low' });
    expect(unauth.status).toBe(401);
  });

  test('invalid criticality returns a 4xx validation response', async () => {
    const res = await request(app)
      .post('/api/v1/assets')
      .set('Authorization', analystToken)
      .send({ asset_name: 'A', asset_type: 'VM', criticality: 'Extreme' });
    expect(res.status).toBe(400);
  });

  test('links assets to incidents and retrieves linked assets', async () => {
    const asset = await request(app)
      .post('/api/v1/assets')
      .set('Authorization', analystToken)
      .send({ asset_name: 'DB Server', asset_type: 'Database', ip_address: '10.0.0.20', criticality: 'Critical' });
    const incident = await pool.query(
      "INSERT INTO incident (title, incident_status, priority) VALUES ('Asset incident', 'Open', 'High') RETURNING incident_id"
    );
    const incidentId = incident.rows[0].incident_id;

    const missing = await request(app)
      .post('/api/v1/assets/link-incident')
      .set('Authorization', analystToken)
      .send({ incident_id: incidentId });
    expect(missing.status).toBe(400);

    const linked = await request(app)
      .post('/api/v1/assets/link-incident')
      .set('Authorization', analystToken)
      .send({ incident_id: incidentId, asset_id: asset.body.asset_id });
    expect(linked.status).toBe(201);
    expect(linked.body).toMatchObject({ incident_id: incidentId, asset_id: asset.body.asset_id });

    const byIncident = await request(app)
      .get(`/api/v1/assets/incident/${incidentId}`)
      .set('Authorization', analystToken);
    expect(byIncident.status).toBe(200);
    expect(byIncident.body.map((a) => a.asset_id)).toEqual([asset.body.asset_id]);

    const unauthenticated = await request(app).get(`/api/v1/assets/incident/${incidentId}`);
    expect(unauthenticated.status).toBe(401);
  });
});
