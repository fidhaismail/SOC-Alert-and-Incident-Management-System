const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth.middleware");
const { writeLimiter, readLimiter } = require("../middleware/rateLimit.middleware");
const logEntry = require("../utils/logger");
const { validateId, validateText } = require("../utils/validators");

// GET all response actions
router.get("/", readLimiter, auth, async (req, res) => {
  try {
    let result;
    if (req.user.role === "Analyst") {
      result = await pool.query(
        `SELECT ra.*
         FROM response_action ra
         JOIN incident i ON i.incident_id = ra.incident_id
         WHERE i.assigned_analyst_id = $1
         ORDER BY ra.action_id`,
        [req.user.user_id]
      );
    } else {
      result = await pool.query("SELECT * FROM response_action ORDER BY action_id");
    }
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create response action
router.post("/", writeLimiter, auth, async (req, res) => {
  try {
    const incident_id = validateId(req.body.incident_id, "incident id");
    const action_type = validateText(req.body.action_type, "action_type", 2, 100);
    const action_description = validateText(req.body.action_description, "action_description", 2, 2000);
    if (req.user.role === "Analyst") {
      const own = await pool.query("SELECT assigned_analyst_id FROM incident WHERE incident_id = $1", [incident_id]);
      if (!own.rows.length) return res.status(404).json({ error: "Incident not found" });
      if (own.rows[0].assigned_analyst_id !== req.user.user_id) return res.status(403).json({ error: "Access denied" });
    }

    const query = `
      INSERT INTO response_action (incident_id, action_type, action_description)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;

    const values = [incident_id, action_type, action_description];
    const result = await pool.query(query, values);
    await logEntry(req.user.user_id, incident_id, "CREATE_RESPONSE_ACTION", `Added response action ${result.rows[0].action_id}`);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
// GET response actions for one incident
router.get("/incident/:incidentId", readLimiter, auth, async (req, res) => {
  try {
    const incidentId = validateId(req.params.incidentId, "incident id");
    if (req.user.role === "Analyst") {
      const own = await pool.query("SELECT assigned_analyst_id FROM incident WHERE incident_id = $1", [incidentId]);
      if (!own.rows.length) return res.status(404).json({ error: "Incident not found" });
      if (own.rows[0].assigned_analyst_id !== req.user.user_id) return res.status(403).json({ error: "Access denied" });
    }

    const result = await pool.query(
      "SELECT * FROM response_action WHERE incident_id = $1 ORDER BY action_id",
      [incidentId]
    );

    res.json(result.rows);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
module.exports = router;
