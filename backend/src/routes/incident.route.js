const express = require('express');
const router = express.Router();

const incidentController = require('../controllers/incident.controller');

// list incidents
router.get('/incidents', incidentController.listIncidents);
router.get('/incidents/:id', incidentController.getIncidentById);

// convert alert → incident
router.post('/alerts/:id/convert', incidentController.convertAlert);



module.exports = router;
