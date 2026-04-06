const db = require('../config/db');
const { error: logError } = console;
let alertAssignedAnalystColumnCheckPromise;

const hasAssignedAnalystColumn = async () => {
    if (!alertAssignedAnalystColumnCheckPromise) {
        alertAssignedAnalystColumnCheckPromise = db.query(
            `SELECT EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_name = 'alert'
                  AND column_name = 'assigned_analyst_id'
            ) AS has_assigned_analyst_id`
        ).then((result) => result.rows[0]?.has_assigned_analyst_id === true)
         .catch((err) => {
            alertAssignedAnalystColumnCheckPromise = null;
            logError('Failed to check alert.assigned_analyst_id column:', err);
            throw err;
         });
    }

    return alertAssignedAnalystColumnCheckPromise;
};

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

exports.listAlerts = async ({ user_id, role } = {}) => {
    const hasDirectAlertAssignment = await hasAssignedAnalystColumn();
    let query = hasDirectAlertAssignment
        ? `
            SELECT a.*, u.user_name AS assigned_analyst_name
            FROM alert a
            LEFT JOIN app_user u ON a.assigned_analyst_id = u.user_id
        `
        : `
            SELECT a.*, NULL::text AS assigned_analyst_name
            FROM alert a
        `;
    const values = [];

    if (role === "Analyst" && user_id) {
        values.push(user_id);

        if (hasDirectAlertAssignment) {
            query = `
                SELECT DISTINCT a.*, u.user_name AS assigned_analyst_name
                FROM alert a
                LEFT JOIN app_user u ON a.assigned_analyst_id = u.user_id
                LEFT JOIN incident i ON i.incident_id = a.incident_id
                WHERE a.assigned_analyst_id = $1
                   OR i.assigned_analyst_id = $1
            `;
        } else {
            query = `
                SELECT DISTINCT a.*, NULL::text AS assigned_analyst_name
                FROM alert a
                LEFT JOIN incident i ON i.incident_id = a.incident_id
                WHERE i.assigned_analyst_id = $1
            `;
        }
    }

    query += ' ORDER BY a.alert_timestamp DESC';

    const result = await db.query(query, values);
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
    const query = `
        UPDATE alert
        SET status = $1
        WHERE alert_id = $2
        RETURNING *;
    `;
    const result = await db.query(query, [status, alert_id]);
    return result.rows[0] || null;
};
