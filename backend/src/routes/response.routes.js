const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const { writeLimiter } = require("../middleware/rateLimit.middleware");

// GET all response actions
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM response_action ORDER BY action_id"
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create response action
router.post("/", writeLimiter, auth, role(["Analyst", "Administrator"]), async (req, res) => {
  try {
    const { incident_id, action_type, action_description } = req.body;

    if (!incident_id || !action_type || !action_description) {
      return res.status(400).json({
        error: "incident_id, action_type, and action_description are required",
      });
    }

    const query = `
      INSERT INTO response_action (incident_id, action_type, action_description)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;

    const values = [incident_id, action_type, action_description];
    const result = await pool.query(query, values);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// GET response actions for one incident
router.get("/incident/:incidentId", async (req, res) => {
  try {
    const { incidentId } = req.params;

    const result = await pool.query(
      "SELECT * FROM response_action WHERE incident_id = $1 ORDER BY action_id",
      [incidentId]
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;
