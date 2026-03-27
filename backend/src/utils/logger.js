const pool = require("../config/db");

async function logEntry(userId, incidentId, action, desc) {
  await pool.query(
    "INSERT INTO log_entry (user_id, incident_id, action_type, description) VALUES ($1,$2,$3,$4)",
    [userId, incidentId, action, desc]
  );
}

module.exports = logEntry;