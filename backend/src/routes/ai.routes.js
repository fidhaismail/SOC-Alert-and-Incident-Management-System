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

module.exports = router;
