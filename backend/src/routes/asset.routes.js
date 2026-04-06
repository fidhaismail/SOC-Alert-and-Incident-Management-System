const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { writeLimiter, readLimiter } = require("../middleware/rateLimit.middleware");
const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const logEntry = require("../utils/logger");
const { validateId, validateText, validateEnum, validateIPv4or6OrEmpty, CRITICALITIES } = require("../utils/validators");

// GET all asset
router.get("/", readLimiter, auth, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM asset ORDER BY asset_id");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create a new asset
router.post("/", writeLimiter, auth, role("Analyst"), async (req, res) => {
  try {
    const asset_name = validateText(req.body.asset_name, "asset_name", 2, 100);
    const asset_type = validateText(req.body.asset_type, "asset_type", 2, 50);
    const ip_address = validateIPv4or6OrEmpty(req.body.ip_address);
    const criticality = req.body.criticality;
    validateEnum(criticality, CRITICALITIES, "criticality");

    const query = `
      INSERT INTO asset (asset_name, asset_type, ip_address, criticality)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;

    const values = [asset_name, asset_type, ip_address, criticality];
    const result = await pool.query(query, values);
    await logEntry(req.user.user_id, null, "CREATE_ASSET", `Created asset ${result.rows[0].asset_id}`);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
// POST link asset to incident
router.post("/link-incident", writeLimiter, auth, async (req, res) => {
  try {
    const incident_id = validateId(req.body.incident_id, "incident id");
    const asset_id = validateId(req.body.asset_id, "asset id");
    if (req.user.role === "Analyst") {
      const own = await pool.query("SELECT assigned_analyst_id FROM incident WHERE incident_id = $1", [incident_id]);
      if (!own.rows.length) return res.status(404).json({ error: "Incident not found" });
      if (own.rows[0].assigned_analyst_id !== req.user.user_id) return res.status(403).json({ error: "Access denied" });
    }

    const query = `
      INSERT INTO incident_asset (incident_id, asset_id)
      VALUES ($1, $2)
      RETURNING *;
    `;

    const values = [incident_id, asset_id];
    const result = await pool.query(query, values);
    await logEntry(req.user.user_id, incident_id, "LINK_ASSET", `Linked asset ${asset_id} to incident ${incident_id}`);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET assets linked to an incident
router.get("/incident/:incidentId", readLimiter, auth, async (req, res) => {
  try {
    const incidentId = validateId(req.params.incidentId, "incident id");
    if (req.user.role === "Analyst") {
      const own = await pool.query("SELECT assigned_analyst_id FROM incident WHERE incident_id = $1", [incidentId]);
      if (!own.rows.length) return res.status(404).json({ error: "Incident not found" });
      if (own.rows[0].assigned_analyst_id !== req.user.user_id) return res.status(403).json({ error: "Access denied" });
    }
    const result = await pool.query(
      `SELECT a.* 
       FROM incident_asset ia
       JOIN asset a ON a.asset_id = ia.asset_id
       WHERE ia.incident_id = $1
       ORDER BY a.asset_id`,
      [incidentId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
module.exports = router;
