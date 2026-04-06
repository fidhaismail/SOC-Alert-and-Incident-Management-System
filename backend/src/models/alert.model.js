const db = require('../config/db');
let hasAssignedAnalystColumnPromise;

const hasAssignedAnalystColumn = async () => {
    if (!hasAssignedAnalystColumnPromise) {
        hasAssignedAnalystColumnPromise = db.query(
            `SELECT EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_name = 'alert'
                  AND column_name = 'assigned_analyst_id'
            ) AS has_assigned_analyst_id`
        ).then((result) => result.rows[0]?.has_assigned_analyst_id === true)
         .catch((err) => {
            hasAssignedAnalystColumnPromise = null;
            throw err;
         });
    }

    return hasAssignedAnalystColumnPromise;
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
    let query = 'SELECT * FROM alert';
    const values = [];

    if (role === "Analyst" && user_id) {
        const hasDirectAlertAssignment = await hasAssignedAnalystColumn();
        const whereClauses = [];

        values.push(user_id);

        if (hasDirectAlertAssignment) {
            whereClauses.push('assigned_analyst_id = $1');
        }

        whereClauses.push(
            `incident_id IN (
                SELECT incident_id FROM incident WHERE assigned_analyst_id = $1
            )`
        );

        query += ` WHERE ${whereClauses.join(' OR ')}`;
    }

    query += ' ORDER BY alert_timestamp DESC';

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
