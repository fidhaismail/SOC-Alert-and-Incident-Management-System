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

exports.listIncidents = async () => {
    const result = await db.query(
        `SELECT i.*, u.user_name AS assigned_analyst_name
         FROM incident i
         LEFT JOIN app_user u ON i.assigned_analyst_id = u.user_id
         ORDER BY i.timestamp DESC`
    );
    return result.rows;
};

exports.listIncidentsForAnalyst = async (analystId) => {
    const result = await db.query(
        `SELECT i.*, u.user_name AS assigned_analyst_name
         FROM incident i
         LEFT JOIN app_user u ON i.assigned_analyst_id = u.user_id
         WHERE i.assigned_analyst_id = $1
         ORDER BY i.timestamp DESC`,
        [analystId]
    );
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
