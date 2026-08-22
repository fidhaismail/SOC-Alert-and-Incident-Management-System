const express = require('express');
const router = express.Router();

const aiController = require('../controllers/ai.controller');
const auth = require('../middleware/auth.middleware');
const role = require('../middleware/role.middleware');
const { writeLimiter } = require('../middleware/rateLimit.middleware');

// POST /api/ai/alerts/:id/analyze
router.post(
  '/alerts/:id/analyze',
  writeLimiter,
  auth,
  role(['Analyst', 'Manager', 'Administrator']),
  aiController.analyzeAlert
);

// POST /api/ai/incidents/:id/analyze
router.post(
  '/incidents/:id/analyze',
  writeLimiter,
  auth,
  role(['Analyst', 'Manager', 'Administrator']),
  aiController.analyzeIncident
);

module.exports = router;
