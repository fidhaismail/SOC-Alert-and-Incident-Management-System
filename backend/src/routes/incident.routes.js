const express = require('express');
const router = express.Router();

const incidentController = require('../controllers/incident.controller');
const auth = require('../middleware/auth.middleware');
const role = require('../middleware/role.middleware');
const { writeLimiter,readLimiter } = require('../middleware/rateLimit.middleware');

// list incidents
router.get('/incidents',readLimiter,auth, incidentController.listIncidents);
router.get('/incidents/:id', readLimiter, auth, incidentController.getIncidentById);
// convert alert → incident
router.post('/alerts/:id/convert', writeLimiter, auth,role(["Analyst"]), incidentController.convertAlert);

// update incident status
router.put('/incidents/:id/status', writeLimiter, auth, role(["Analyst"]), incidentController.updateIncidentStatus);



module.exports = router;
