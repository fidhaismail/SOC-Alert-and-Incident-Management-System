const pool = require("../config/db");

// GET incident by ID
const getIncidentById = async (
    incident_id
) => {

    const result = await pool.query(
        `SELECT *
         FROM incident
         WHERE incident_id = $1`,
        [incident_id]
    );

    return result.rows[0];
};

// GET analyst by ID
const getAnalystById = async (
    analyst_id
) => {

    const result = await pool.query(
        `SELECT *
         FROM app_user
         WHERE user_id = $1
         AND role = 'Analyst'`,
        [analyst_id]
    );

    return result.rows[0];
};

// ASSIGN analyst
const assignAnalyst = async (
    analyst_id,
    incident_id
) => {

    await pool.query(
        `UPDATE incident
         SET assigned_analyst_id = $1
         WHERE incident_id = $2`,
        [analyst_id, incident_id]
    );
};

module.exports = {
    getIncidentById,
    getAnalystById,
    assignAnalyst
};