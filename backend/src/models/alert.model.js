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
    `SELECT a.*, u.user_name AS assigned_analyst_name
     FROM alert a
     LEFT JOIN app_user u ON a.assigned_analyst_id = u.user_id
     WHERE a.alert_id = $1`,
    [id]
    );
    return result.rows.length ? result.rows[0]: null;
};

exports.getAlertWithAssignment = async (id) => {
    const result = await db.query(
        `SELECT a.*, a.assigned_analyst_id, u.user_name AS assigned_analyst_name
         FROM alert a
         LEFT JOIN app_user u ON a.assigned_analyst_id = u.user_id
         WHERE a.alert_id = $1`,
        [id]
    );
    return result.rows.length ? result.rows[0] : null;
};

exports.listAlerts = async () => {
    const result = await db.query(
        `SELECT a.*, u.user_name AS assigned_analyst_name
         FROM alert a
         LEFT JOIN app_user u ON a.assigned_analyst_id = u.user_id
         ORDER BY a.alert_timestamp DESC`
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

exports.assignAnalystToAlert = async (alert_id, analyst_id) => {
    await db.query(
        `UPDATE alert
         SET assigned_analyst_id = $1
         WHERE alert_id = $2`,
        [analyst_id, alert_id]
    );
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
