const express = require('express');
const router = express.Router();

const incidentController = require('../controllers/incident.controller');
const auth = require('../middleware/auth.middleware');
const role = require('../middleware/role.middleware');
const { writeLimiter } = require("../middleware/rateLimit.middleware");

// list incidents
router.get('/incidents', incidentController.listIncidents);
router.get('/incidents/:id', incidentController.getIncidentById);
router.put('/incidents/:id/status', writeLimiter, auth, incidentController.updateIncidentStatus);

// convert alert → incident
router.post(
  '/alerts/:id/convert',
  writeLimiter,
  auth,
  (req, res, next) => {
    const userRole = req.user?.role;
    if (userRole === "Manager" || userRole === "Administrator") {
      return res.status(403).json({
        message: "Access denied: Only analysts can convert alerts to incidents"
      });
    }
    next();
  },
  role("Analyst"),
  incidentController.convertAlert
);



module.exports = router;
