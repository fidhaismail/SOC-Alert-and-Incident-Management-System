const pool = require("../config/db");
const logEntry = require("../utils/logger");

function normalizePayload(body) {
  if (body && body.type && body.record_id && body.analyst_id) {
    return {
      type: String(body.type).toLowerCase(),
      record_id: Number(body.record_id),
      analyst_id: Number(body.analyst_id)
    };
  }

  // Backward-compatible payload: { incident_id, analyst_id }
  if (body && body.incident_id && body.analyst_id) {
    return {
      type: "incident",
      record_id: Number(body.incident_id),
      analyst_id: Number(body.analyst_id)
    };
  }

  return null;
}

exports.assignAnalyst = async (req,res) => {
  const payload = normalizePayload(req.body);

  if (!payload || !payload.record_id || !payload.analyst_id || !payload.type) {
    return res.status(400).json({
      message: "type, record_id, and analyst_id are required"
    });
  }

  if (!["incident", "alert"].includes(payload.type)) {
    return res.status(400).json({ message: "Invalid type. Use 'alert' or 'incident'" });
  }

  try {
    const analyst = await pool.query(
      "SELECT user_id FROM app_user WHERE user_id = $1 AND role = 'Analyst'",
      [payload.analyst_id]
    );

    if (analyst.rows.length === 0) {
      return res.status(400).json({ message:"Analyst not found" });
    }

    if (payload.type === "incident") {
      const incident = await pool.query(
        "SELECT incident_id, assigned_analyst_id FROM incident WHERE incident_id = $1",
        [payload.record_id]
      );

      if (incident.rows.length === 0) {
        return res.status(404).json({ message: "Incident not found" });
      }

      const previousAssignee = incident.rows[0].assigned_analyst_id;

      await pool.query(
        "UPDATE incident SET assigned_analyst_id = $1 WHERE incident_id = $2",
        [payload.analyst_id, payload.record_id]
      );

      const action =
        previousAssignee && Number(previousAssignee) !== Number(payload.analyst_id)
          ? "REASSIGN_ANALYST"
          : "ASSIGN_ANALYST";

      await logEntry(
        req.user.user_id,
        payload.record_id,
        action,
        `Analyst ${payload.analyst_id} assigned to incident ${payload.record_id}`
      );

      return res.json({
        message:
          action === "REASSIGN_ANALYST"
            ? "Analyst reassigned successfully"
            : "Analyst assigned successfully"
      });
    }

    const alert = await pool.query(
      "SELECT alert_id, incident_id, assigned_analyst_id FROM alert WHERE alert_id = $1",
      [payload.record_id]
    );

    if (alert.rows.length === 0) {
      return res.status(404).json({ message: "Alert not found" });
    }

    const previousAssignee = alert.rows[0].assigned_analyst_id;
    const linkedIncidentId = alert.rows[0].incident_id || null;

    await pool.query(
      "UPDATE alert SET assigned_analyst_id = $1 WHERE alert_id = $2",
      [payload.analyst_id, payload.record_id]
    );

    const action =
      previousAssignee && Number(previousAssignee) !== Number(payload.analyst_id)
        ? "REASSIGN_ANALYST"
        : "ASSIGN_ANALYST";

    await logEntry(
      req.user.user_id,
      linkedIncidentId,
      action,
      `Analyst ${payload.analyst_id} assigned to alert ${payload.record_id}`
    );

    return res.json({
      message:
        action === "REASSIGN_ANALYST"
          ? "Analyst reassigned successfully"
          : "Analyst assigned successfully"
    });
  } catch(err) {
    console.error(err);
    res.status(500).json({message: "Server error"});
  }
};
