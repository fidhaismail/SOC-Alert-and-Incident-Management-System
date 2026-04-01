const db = require('../config/db');

exports.insertAlert = async (alert) => {
    const query = '
        INSERT INTO ALERT
        (alert_description, severity_level, status, alert_timestamp, created_by)
        VALUES($1,$2,$3,$4,$5)
        RETURNING *;
        ';
        
    const values = [
        alert.description, alert.severity, alert.status, alert.timestamp, alert.created_by];
   
   const result = await db.query(query,values);
   return result.rows[0];
};

exports.getAlertById = async (id) => {
    const result = await db.query(
    'SELECT * FROM ALERT WHERE alert_id = $1',[id]
    );
    return result.rows.length ? result.rows[0]: null;
};

exports.assignIncidentToAlert = async (alert_id,incident_id) => {
    const query = ` 
        UPDATE alert
        SET incident_id = $1
        WHERE alert_id = $2
        `;
    await db.query(query,[incident_id,alert_id]);
};

exports.getAlertById = async (id) => {
    const alert = await alertModel.getAlertById(id);

    if (!alert) {
        throw new Error("Alert not found");
    }

    return alert;
};
exports.assignIncidentToAlert = async (alert_id, incident_id) => {

    const alert = await alertModel.getAlertById(alert_id);
    if (!alert) {
        throw new Error("Alert not found");
    }

    return await alertModel.assignIncidentToAlert(alert_id, incident_id);
};
