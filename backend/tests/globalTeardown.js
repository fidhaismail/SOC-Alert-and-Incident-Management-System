const path = require('path');
const { Client } = require('pg');

const backendRoot = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(backendRoot, '.env'), quiet: true });

const TEST_DB_NAME = process.env.TEST_DB_NAME || 'soc_test_db';

function clientConfig(database) {
  return {
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT),
  };
}

module.exports = async () => {
  if (!/^[A-Za-z0-9_]+$/.test(TEST_DB_NAME)) return;
  if (TEST_DB_NAME === process.env.DB_NAME) {
    throw new Error('Refusing to drop the production/dev database');
  }
  const admin = new Client(clientConfig('postgres'));
  await admin.connect();
  try {
    await admin.query(
      'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()',
      [TEST_DB_NAME]
    );
    await admin.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}"`);
  } finally {
    await admin.end();
  }
};
