const express = require('express');
const router = express.Router();

const incidentController = require('../controllers/incident.controller');
const auth = require("../middleware/auth.middleware");
const { writeLimiter, readLimiter } = require("../middleware/rateLimit.middleware");

// list incidents
router.get('/incidents', readLimiter, auth, incidentController.listIncidents);
router.get('/incidents/:id', readLimiter, auth, incidentController.getIncidentById);

// convert alert → incident
router.post('/alerts/:id/convert', writeLimiter, auth, incidentController.convertAlert);



module.exports = router;
