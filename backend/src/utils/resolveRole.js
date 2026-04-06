const db = require('../config/db');

module.exports = async (user_id, role) => {
  if (!user_id) {
    return role;
  }

  const result = await db.query(
    'SELECT role FROM app_user WHERE user_id = $1',
    [user_id]
  );

  return result.rows[0]?.role || role;
};
