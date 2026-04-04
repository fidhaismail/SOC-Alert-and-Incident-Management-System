const express = require('express');
const router = express.Router();

const incidentController = require('../controllers/incident.controller');

// convert alert → incident
router.post('/alerts/:id/convert', incidentController.convertAlert);


router.put('/incidents/assignAnalyst', incidentController.assignAnalystToIncident);

module.exports = router;
