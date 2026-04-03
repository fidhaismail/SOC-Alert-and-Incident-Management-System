const express = require('express');
const router = express.Router();
const incidentController = require('../controllers/incident.controller');

router.post('/alert/:id/convert', incidentController.convertAlert);

module.exports = router;
