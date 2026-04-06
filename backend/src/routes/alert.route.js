const express = require('express');
const router = express.Router();

const alertController = require('../controllers/alert.controller');
const auth = require('../middleware/auth.middleware');
const role = require('../middleware/role.middleware');
const { writeLimiter } = require("../middleware/rateLimit.middleware");

// create alert
router.post(
  '/alerts',
  writeLimiter,
  auth,
  role("Analyst", { deniedMessage: "Forbidden: Only Analysts can create alerts" }),
  alertController.createAlert
);

// list alerts
router.get('/alerts', alertController.listAlerts);

// get alert by id
router.get('/alerts/:id', alertController.getAlertById);

// update alert status
router.put('/alerts/:id/status', writeLimiter, auth, alertController.updateAlertStatus);

// assign incident to alert
router.put('/alerts/assign', alertController.assignIncidentToAlert);

module.exports = router;
