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
router.post('/alerts/:id/convert', writeLimiter, auth, role(["Analyst", "Administrator"]), incidentController.convertAlert);



module.exports = router;
