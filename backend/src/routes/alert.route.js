const express = require('express');
const router = express.Router();

const alertController = require('../controllers/alert.controller');
const auth = require("../middleware/auth.middleware");
const { writeLimiter, readLimiter } = require("../middleware/rateLimit.middleware");

// create alert
router.post('/alerts', writeLimiter, auth, alertController.createAlert);

// list alerts
router.get('/alerts', readLimiter, auth, alertController.listAlerts);

// get alert by id
router.get('/alerts/:id', readLimiter, auth, alertController.getAlertById);

// assign incident to alert
router.put('/alerts/assign', writeLimiter, auth, alertController.assignIncidentToAlert);

module.exports = router;
