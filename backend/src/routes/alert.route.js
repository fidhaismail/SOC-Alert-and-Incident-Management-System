const express = require('express');
const router = express.Router();

const alertController = require('../controllers/alert.controller');
const auth = require('../middleware/auth.middleware');
const { writeLimiter } = require("../middleware/rateLimit.middleware");

// create alert
router.post('/alerts', alertController.createAlert);

// list alerts
router.get('/alerts', auth, alertController.listAlerts);

// get alert by id
router.get('/alerts/:id', auth, alertController.getAlertById);

// update alert status
router.put('/alerts/:id/status', writeLimiter, auth, alertController.updateAlertStatus);

// assign incident to alert
router.put('/alerts/assign', alertController.assignIncidentToAlert);

module.exports = router;
