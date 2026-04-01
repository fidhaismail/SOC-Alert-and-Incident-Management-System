const db = require('../config/db');

exports.insertIncident = async (incident) => {
    const query = `
        INSERT INTO INCIDENT
        (title, incident_status, priority, timestamp)
        VALUES($1,$2,$3,$4)
        RETURNING *;
        `;
        
    const values = [
        incident.title, incident.status,incident.priority, incident.timestamp];
   
   const result = await db.query(query,values);
   return result.rows[0];
};

exports.getIncidentById = async (id) => {
    const result = await db.query(
    'SELECT * FROM INCIDENT WHERE incident_id = $1',[id]
    );
    return result.rows.length ? result.rows[0]: null;
};

