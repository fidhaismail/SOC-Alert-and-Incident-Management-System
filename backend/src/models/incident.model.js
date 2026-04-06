const db = require('../config/db');
exports.insertIncident = async (incident) => {
    const query = `
        INSERT INTO incident
        (title, incident_status, priority, timestamp)
        VALUES($1,$2,$3,$4)
        RETURNING *;
        `;
        
    const values = [
        incident.title, incident.incident_status,incident.priority, incident.timestamp];

   const result = await db.query(query,values);   
   return result.rows[0];
};

exports.getIncidentById = async (id) => {
    const result = await db.query(
    'SELECT * FROM incident WHERE incident_id = $1',[id]
    );
    return result.rows.length ? result.rows[0]: null;
};

exports.listIncidents = async ({ user_id, role } = {}) => {
    let query = `
        SELECT i.*, u.user_name AS assigned_analyst_name
        FROM incident i
        LEFT JOIN app_user u ON i.assigned_analyst_id = u.user_id
    `;
    const values = [];

    if (role === "Analyst" && user_id) {
        query += ` WHERE i.assigned_analyst_id = $1`;
        values.push(user_id);
    }

    query += ` ORDER BY i.timestamp DESC`;

    const result = await db.query(query, values);
    return result.rows;
};

exports.assignAnalystToIncident = async (incident_id,analyst_id) => {
    const query= `
        UPDATE incident
        SET assigned_analyst_id = $1
        WHERE incident_id = $2
        `;
    const result = await db.query(query,[analyst_id,incident_id]);
};

exports.updateIncidentStatus = async (incident_id, status) => {
    const query = `
        UPDATE incident
        SET incident_status = $1
        WHERE incident_id = $2
        RETURNING *;
    `;
    const result = await db.query(query, [status, incident_id]);
    return result.rows[0] || null;
};
