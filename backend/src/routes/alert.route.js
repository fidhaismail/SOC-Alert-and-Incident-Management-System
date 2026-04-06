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
  role("Analyst", {
    deniedMessage: (req) => {
      const userRole = req.user?.role;
      if (userRole === "Manager" || userRole === "Administrator" || userRole === "Admin") {
        return "Access denied: Only analysts can create alerts";
      }
      return "Access denied";
    }
  }),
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
