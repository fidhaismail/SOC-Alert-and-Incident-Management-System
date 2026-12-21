const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { resetDb, seedUsers, tokenFor, closeDb, pool } = require('./helpers/db');

describe('user management API integration', () => {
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

  test('Administrator creates a user with hashed password and audit log', async () => {
    const res = await request(app)
      .post('/users')
      .set('Authorization', adminToken)
      .send({
        user_name: 'new_analyst',
        email: 'new_analyst@example.test',
        password: 'NewUserPass123!',
        role: 'Analyst',
      });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'User created successfully' });

    const row = await pool.query('SELECT * FROM app_user WHERE email = $1', ['new_analyst@example.test']);
    expect(row.rows).toHaveLength(1);
    expect(row.rows[0].password).not.toBe('NewUserPass123!');
    await expect(bcrypt.compare('NewUserPass123!', row.rows[0].password)).resolves.toBe(true);

    const logs = await pool.query("SELECT * FROM log_entry WHERE action_type = 'CREATE_USER'");
    expect(logs.rows).toHaveLength(1);
  });

  test('lists users without password fields and lists analysts', async () => {
    const res = await request(app).get('/users').set('Authorization', adminToken);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
    for (const user of res.body) {
      expect(user).not.toHaveProperty('password');
    }

    const analysts = await request(app)
      .get('/users/analysts')
      .set('Authorization', managerToken);
    expect(analysts.status).toBe(200);
    expect(analysts.body).toHaveLength(2);
    expect(analysts.body.every((u) => u.role === 'Analyst')).toBe(true);
  });

  test('rejects duplicate email and invalid user payloads', async () => {
    const duplicate = await request(app)
      .post('/users')
      .set('Authorization', adminToken)
      .send({
        user_name: 'dupe',
        email: 'test_admin@example.test',
        password: 'Pass123!',
        role: 'Analyst',
      });
    expect(duplicate.status).toBe(400);
    expect(duplicate.body).toEqual({ message: 'Email already exists' });

    const missing = await request(app)
      .post('/users')
      .set('Authorization', adminToken)
      .send({ user_name: 'incomplete' });
    expect(missing.status).toBe(400);

    const invalidRole = await request(app)
      .post('/users')
      .set('Authorization', adminToken)
      .send({
        user_name: 'bad_role',
        email: 'bad_role@example.test',
        password: 'Pass123!',
        role: 'Superuser',
      });
    expect(invalidRole.status).toBe(400);
  });

  test('Administrator updates a user and gets 404 for missing user', async () => {
    const target = users.analyst2;
    const updated = await request(app)
      .put(`/users/${target.user_id}`)
      .set('Authorization', adminToken)
      .send({ user_name: 'renamed_analyst', email: 'renamed@example.test', role: 'Manager' });
    expect(updated.status).toBe(200);
    expect(updated.body.user).toMatchObject({
      user_id: target.user_id,
      user_name: 'renamed_analyst',
      email: 'renamed@example.test',
      role: 'Manager',
    });

    const dbRow = await pool.query('SELECT user_name, role FROM app_user WHERE user_id = $1', [target.user_id]);
    expect(dbRow.rows[0]).toEqual({ user_name: 'renamed_analyst', role: 'Manager' });
    const logs = await pool.query("SELECT * FROM log_entry WHERE action_type = 'UPDATE_USER'");
    expect(logs.rows).toHaveLength(1);

    const missing = await request(app)
      .put('/users/99999')
      .set('Authorization', adminToken)
      .send({ user_name: 'x', email: 'x@example.test', role: 'Analyst' });
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ message: 'User not found' });
  });

  test('Administrator deletes a user', async () => {
    const target = users.analyst2;
    const res = await request(app)
      .delete(`/users/${target.user_id}`)
      .set('Authorization', adminToken);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'User deleted' });

    const dbRow = await pool.query('SELECT user_id FROM app_user WHERE user_id = $1', [target.user_id]);
    expect(dbRow.rows).toHaveLength(0);
  });

  test('user management endpoints enforce Administrator role', async () => {
    for (const token of [managerToken, analystToken]) {
      expect((await request(app).get('/users').set('Authorization', token)).status).toBe(403);
      expect((await request(app).post('/users').set('Authorization', token).send({})).status).toBe(403);
      expect((await request(app).put('/users/1').set('Authorization', token).send({})).status).toBe(403);
      expect((await request(app).delete('/users/1').set('Authorization', token)).status).toBe(403);
    }

    expect((await request(app).get('/users')).status).toBe(401);
    expect((await request(app).delete('/users/1')).status).toBe(401);
  });
});
