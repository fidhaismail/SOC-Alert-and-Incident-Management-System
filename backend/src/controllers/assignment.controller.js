const pool = require("../config/db");
const logEntry = require("../utils/logger");

const isValidAnalyst = async (analyst_id) => {
    const analyst = await pool.query(
        "SELECT user_id FROM app_user WHERE user_id = $1 AND role = 'Analyst'",
        [analyst_id]
    );
    return analyst.rows.length > 0;
};

exports.assignAnalyst = async (req, res) => {
    const { incident_id, analyst_id } = req.body;

    try {
        if (!incident_id || !analyst_id) {
            return res.status(400).json({ message: "incident_id and analyst_id are required" });
        }

        const incident = await pool.query(
            "SELECT incident_id, assigned_analyst_id FROM incident WHERE incident_id = $1",
            [incident_id]
        );
        if (incident.rows.length === 0) {
            return res.status(404).json({ message: "Incident not found" });
        }

        const analystExists = await isValidAnalyst(analyst_id);
        if (!analystExists) {
            return res.status(400).json({ message: "Analyst not found" });
        }

        const previousAnalystId = incident.rows[0].assigned_analyst_id;

        await pool.query(
            "UPDATE incident SET assigned_analyst_id = $1 WHERE incident_id = $2",
            [analyst_id, incident_id]
        );

        await logEntry(
            req.user.user_id,
            incident_id,
            previousAnalystId ? "REASSIGN_ANALYST" : "ASSIGN_ANALYST",
            previousAnalystId
                ? `Incident ${incident_id} reassigned from analyst ${previousAnalystId} to analyst ${analyst_id}`
                : `Incident ${incident_id} assigned to analyst ${analyst_id}`
        );

        return res.json({ message: "Analyst assigned successfully" });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
};

exports.assignRecordAnalyst = async (req, res) => {
    const { type, record_id, analyst_id } = req.body;

    try {
        if (!type || !record_id || !analyst_id) {
            return res.status(400).json({ message: "type, record_id and analyst_id are required" });
        }

        if (!["alert", "incident"].includes(type)) {
            return res.status(400).json({ message: "type must be 'alert' or 'incident'" });
        }

        const analystExists = await isValidAnalyst(analyst_id);
        if (!analystExists) {
            return res.status(400).json({ message: "Analyst not found" });
        }

        if (type === "incident") {
            const incident = await pool.query(
                "SELECT incident_id, assigned_analyst_id FROM incident WHERE incident_id = $1",
                [record_id]
            );
            if (incident.rows.length === 0) {
                return res.status(404).json({ message: "Incident not found" });
            }

            const previousAnalystId = incident.rows[0].assigned_analyst_id;

            await pool.query(
                "UPDATE incident SET assigned_analyst_id = $1 WHERE incident_id = $2",
                [analyst_id, record_id]
            );

            await logEntry(
                req.user.user_id,
                record_id,
                previousAnalystId ? "REASSIGN_ANALYST" : "ASSIGN_ANALYST",
                previousAnalystId
                    ? `Incident ${record_id} reassigned from analyst ${previousAnalystId} to analyst ${analyst_id}`
                    : `Incident ${record_id} assigned to analyst ${analyst_id}`
            );

            return res.json({ message: "Analyst assigned successfully" });
        }

        const hasAssignedColumnResult = await pool.query(
            `SELECT EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_name = 'alert'
                  AND column_name = 'assigned_analyst_id'
            ) AS has_assigned_analyst_id`
        );

        if (!hasAssignedColumnResult.rows[0]?.has_assigned_analyst_id) {
            return res.status(400).json({
                message: "Alert assignment is not supported by current schema"
            });
        }

        const alert = await pool.query(
            "SELECT alert_id, assigned_analyst_id, incident_id FROM alert WHERE alert_id = $1",
            [record_id]
        );
        if (alert.rows.length === 0) {
            return res.status(404).json({ message: "Alert not found" });
        }

        const previousAnalystId = alert.rows[0].assigned_analyst_id;

        await pool.query(
            "UPDATE alert SET assigned_analyst_id = $1 WHERE alert_id = $2",
            [analyst_id, record_id]
        );

        await logEntry(
            req.user.user_id,
            alert.rows[0].incident_id || null,
            previousAnalystId ? "REASSIGN_ALERT_ANALYST" : "ASSIGN_ALERT_ANALYST",
            previousAnalystId
                ? `Alert ${record_id} reassigned from analyst ${previousAnalystId} to analyst ${analyst_id}`
                : `Alert ${record_id} assigned to analyst ${analyst_id}`
        );

        return res.json({ message: "Analyst assigned successfully" });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
};
