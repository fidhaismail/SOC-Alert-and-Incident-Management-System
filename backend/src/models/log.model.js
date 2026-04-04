const db = require('../config/db');

exports.insertLog = async (log) => {
    const query = `
        INSERT INTO log_entry
        (incident_id, user_id, action_type, description)
        VALUES ($1, $2, $3, $4)
    `;

    const values = [
        log.incident_id,
        log.user_id,
        log.action_type,
        log.description
    ];

    await db.query(query, values);
};
