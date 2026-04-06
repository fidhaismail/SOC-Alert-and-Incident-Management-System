const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { writeLimiter, readLimiter } = require("../middleware/rateLimit.middleware");
const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");

// GET all asset
router.get("/", async (req, res) => {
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
    const { asset_name, asset_type, ip_address, criticality } = req.body;

    if (!asset_name || !asset_type || !criticality) {
      return res.status(400).json({ error: "asset_name, asset_type, and criticality are required" });
    }

    const query = `
      INSERT INTO asset (asset_name, asset_type, ip_address, criticality)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;

    const values = [asset_name, asset_type, ip_address, criticality];
    const result = await pool.query(query, values);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// POST link asset to incident
router.post("/link-incident", writeLimiter, auth, role(["Analyst", "Administrator"]), async (req, res) => {
  try {
    const { incident_id, asset_id } = req.body;

    if (!incident_id || !asset_id) {
      return res.status(400).json({ error: "incident_id and asset_id are required" });
    }

    const query = `
      INSERT INTO incident_asset (incident_id, asset_id)
      VALUES ($1, $2)
      RETURNING *;
    `;

    const values = [incident_id, asset_id];
    const result = await pool.query(query, values);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET assets linked to an incident
router.get("/incident/:incidentId", readLimiter, async (req, res) => {
  try {
    const { incidentId } = req.params;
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
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;
