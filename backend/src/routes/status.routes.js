const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth.middleware");
const { writeLimiter } = require("../middleware/rateLimit.middleware");
const logEntry = require("../utils/logger");
const { validateId, validateEnum, ALERT_STATUSES, INCIDENT_STATUSES } = require("../utils/validators");

router.put("/alerts/:id/status", writeLimiter, auth, async (req, res) => {
  try {
    if (!["Analyst", "Manager", "Administrator"].includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }
    const id = validateId(req.params.id, "alert id");
    const status = req.body?.status;
    validateEnum(status, ALERT_STATUSES, "alert status");

    const ownCheck = await pool.query(
      "SELECT alert_id, incident_id, created_by FROM alert WHERE alert_id = $1",
      [id]
    );
    if (!ownCheck.rows.length) return res.status(404).json({ message: "Alert not found" });
    if (req.user.role === "Analyst" && ownCheck.rows[0].created_by !== req.user.user_id) {
      return res.status(403).json({ message: "Access denied" });
    }

    const updated = await pool.query(
      "UPDATE alert SET status = $1 WHERE alert_id = $2 RETURNING *",
      [status, id]
    );
    await logEntry(req.user.user_id, ownCheck.rows[0].incident_id || null, "UPDATE_ALERT_STATUS", `Alert ${id} status -> ${status}`);
    return res.json({ message: "Alert status updated", data: updated.rows[0] });
  } catch (err) {
    return res.status(400).json({ message: err.message || "Invalid request" });
  }
});

router.put("/incidents/:id/status", writeLimiter, auth, async (req, res) => {
  try {
    if (!["Analyst", "Manager", "Administrator"].includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }
    const id = validateId(req.params.id, "incident id");
    const status = req.body?.status;
    validateEnum(status, INCIDENT_STATUSES, "incident status");

    if (req.user.role === "Analyst") {
      const own = await pool.query("SELECT assigned_analyst_id FROM incident WHERE incident_id = $1", [id]);
      if (!own.rows.length) return res.status(404).json({ message: "Incident not found" });
      if (own.rows[0].assigned_analyst_id !== req.user.user_id) {
        return res.status(403).json({ message: "Access denied" });
      }
    }

    const updated = await pool.query(
      "UPDATE incident SET incident_status = $1 WHERE incident_id = $2 RETURNING *",
      [status, id]
    );
    if (!updated.rows.length) return res.status(404).json({ message: "Incident not found" });
    await logEntry(req.user.user_id, id, "UPDATE_INCIDENT_STATUS", `Incident ${id} status -> ${status}`);
    return res.json({ message: "Incident status updated", data: updated.rows[0] });
  } catch (err) {
    return res.status(400).json({ message: err.message || "Invalid request" });
  }
});

module.exports = router;
