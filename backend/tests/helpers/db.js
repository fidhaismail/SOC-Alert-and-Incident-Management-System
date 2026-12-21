const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../../src/config/db');

const TEST_PASSWORD = 'TestPass123!';

const ROLE_USERS = [
  { key: 'admin', user_name: 'test_admin', email: 'test_admin@example.test', role: 'Administrator' },
  { key: 'manager', user_name: 'test_manager', email: 'test_manager@example.test', role: 'Manager' },
  { key: 'analyst', user_name: 'test_analyst', email: 'test_analyst@example.test', role: 'Analyst' },
  { key: 'analyst2', user_name: 'test_analyst2', email: 'test_analyst2@example.test', role: 'Analyst' },
];

async function resetDb() {
  await pool.query(
    'TRUNCATE TABLE log_entry, incident_asset, response_action, alert, incident, asset, app_user RESTART IDENTITY CASCADE'
  );
}

async function seedUsers() {
  const hash = await bcrypt.hash(TEST_PASSWORD, 4);
  const users = {};
  for (const u of ROLE_USERS) {
    const result = await pool.query(
      `INSERT INTO app_user (user_name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING user_id, user_name, email, role`,
      [u.user_name, u.email, hash, u.role]
    );
    users[u.key] = result.rows[0];
  }
  return users;
}

function tokenFor(user) {
  return jwt.sign(
    { user_id: user.user_id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

async function closeDb() {
  await pool.end();
}

module.exports = {
  TEST_PASSWORD,
  ROLE_USERS,
  resetDb,
  seedUsers,
  tokenFor,
  closeDb,
  pool,
};
