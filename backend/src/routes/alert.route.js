const express = require('express');
const router = express.Router();

const alertController = require('../controllers/alert.controller');

// create alert
router.post('/alerts', alertController.createAlert);

// list alerts
router.get('/alerts', alertController.listAlerts);

// get alert by id
router.get('/alerts/:id', alertController.getAlertById);

// assign incident to alert
router.put('/alerts/assign', alertController.assignIncidentToAlert);

module.exports = router;
