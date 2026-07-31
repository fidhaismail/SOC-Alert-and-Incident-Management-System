const pool = require("../config/db");

// GET all response actions
const getResponses = async () => {

    const result = await pool.query(
        "SELECT * FROM response_action ORDER BY action_id"
    );

    return result.rows;
};

// CREATE response action
const createResponse = async (
    incident_id,
    action_type,
    action_description
) => {

    const query = `
        INSERT INTO response_action (
            incident_id,
            action_type,
            action_description
        )
        VALUES ($1, $2, $3)
        RETURNING *;
    `;

    const values = [
        incident_id,
        action_type,
        action_description
    ];

    const result =
        await pool.query(query, values);

    return result.rows[0];
};

// GET responses by incident
const getResponsesByIncident = async (
    incidentId
) => {

    const result = await pool.query(
        `SELECT *
         FROM response_action
         WHERE incident_id = $1
         ORDER BY action_id`,
        [incidentId]
    );

    return result.rows;
};

module.exports = {
    getResponses,
    createResponse,
    getResponsesByIncident
};