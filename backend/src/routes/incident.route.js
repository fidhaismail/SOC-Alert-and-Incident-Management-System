const express = require('express');
const router = express.Router();

const incidentController = require('../controllers/incident.controller');
const auth = require('../middleware/auth.middleware');

// list incidents
router.get('/incidents', incidentController.listIncidents);
router.get('/incidents/:id', incidentController.getIncidentById);
router.put('/incidents/:id/status', auth, incidentController.updateIncidentStatus);

// convert alert → incident
router.post('/alerts/:id/convert', incidentController.convertAlert);



module.exports = router;
