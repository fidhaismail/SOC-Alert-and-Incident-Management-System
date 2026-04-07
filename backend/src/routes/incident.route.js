const express = require('express');
const router = express.Router();

const incidentController = require('../controllers/incident.controller');
const auth = require('../middleware/auth.middleware');
const { writeLimiter } = require('../middleware/rateLimit.middleware');

// list incidents
router.get('/incidents', incidentController.listIncidents);
router.get('/incidents/:id', incidentController.getIncidentById);

// convert alert → incident
router.post('/alerts/:id/convert', incidentController.convertAlert);

// update incident status
router.put('/incidents/:id/status', writeLimiter, auth, incidentController.updateIncidentStatus);



module.exports = router;
