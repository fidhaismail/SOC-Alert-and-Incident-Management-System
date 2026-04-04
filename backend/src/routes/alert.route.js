const express = require('express');
const router = express.Router();

const alertController = require('../controllers/alert.controller');

// create alert
router.post('/alerts', alertController.createAlert);

// get alert by id
router.get('/alerts/:id', alertController.getAlertById);

// assign incident to alert
router.put('/alerts/assign', alertController.assignIncidentToAlert);

module.exports = router;
