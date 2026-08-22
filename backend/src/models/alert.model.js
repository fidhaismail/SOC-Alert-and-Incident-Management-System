const db = require('../config/db');

exports.insertAlert = async (alert) => {
    const query = `
        INSERT INTO alert
        (alert_description, severity_level, status, alert_timestamp, created_by)
        VALUES($1,$2,$3,$4,$5)
        RETURNING *;
        `;
        
    const values = [
        alert.description, alert.severity, alert.status, alert.timestamp, alert.created_by];
   
   const result = await db.query(query,values);
   return result.rows[0];
};

exports.getAlertById = async (id) => {
    const result = await db.query(
    'SELECT * FROM alert WHERE alert_id = $1',[id]
    );
    return result.rows.length ? result.rows[0]: null;
};

exports.getAlertWithAssignment = async (id) => {
    const result = await db.query(
        `SELECT a.*, i.assigned_analyst_id
         FROM alert a
         LEFT JOIN incident i ON a.incident_id = i.incident_id
         WHERE a.alert_id = $1`,
        [id]
    );
    return result.rows.length ? result.rows[0] : null;
};

exports.listAlerts = async () => {
    const result = await db.query(
        'SELECT * FROM alert ORDER BY alert_timestamp DESC'
    );
    return result.rows;
};

exports.assignIncidentToAlert = async (alert_id,incident_id) => {
    const query = ` 
        UPDATE alert
        SET incident_id = $1
        WHERE alert_id = $2
        `;
    const result = await db.query(query,[incident_id,alert_id]);
};

exports.updateAlertStatus = async (alert_id, status) => {
    const result = await db.query(
        `UPDATE alert
         SET status = $1
         WHERE alert_id = $2
         RETURNING *`,
        [status, alert_id]
    );
    return result.rows.length ? result.rows[0] : null;
};

exports.getAlertsByIncidentId = async (incidentId) => {
    const result = await db.query(
        'SELECT * FROM alert WHERE incident_id = $1 ORDER BY alert_timestamp DESC',
        [incidentId]
    );
    return result.rows;
};
