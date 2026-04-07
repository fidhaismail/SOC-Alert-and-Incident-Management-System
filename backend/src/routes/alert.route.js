const express = require('express');
const router = express.Router();

const alertController = require('../controllers/alert.controller');
const auth = require('../middleware/auth.middleware');
const role = require('../middleware/role.middleware');
const { readLimiter, writeLimiter } = require("../middleware/rateLimit.middleware");

// create alert
router.post('/alerts', writeLimiter, auth, role(["Analyst", "Manager", "Administrator"]), alertController.createAlert);

// list alerts
router.get('/alerts', readLimiter, auth, role(["Analyst", "Manager", "Administrator"]), alertController.listAlerts);

// get alert by id
router.get('/alerts/:id', readLimiter, auth, role(["Analyst", "Manager", "Administrator"]), alertController.getAlertById);

// update alert status
router.put('/alerts/:id/status', writeLimiter, auth, role(["Analyst", "Manager", "Administrator"]), alertController.updateAlertStatus);

// assign incident to alert
router.put('/alerts/assign', alertController.assignIncidentToAlert);

module.exports = router;
