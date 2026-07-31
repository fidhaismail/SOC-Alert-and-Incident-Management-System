const express = require("express");

const router = express.Router();

const responseController =
    require("../controllers/response.controller");

const auth =
    require("../middleware/auth.middleware");

const role =
    require("../middleware/role.middleware");

const {
    writeLimiter,
    readLimiter
} = require("../middleware/rateLimit.middleware");

// GET all response actions
router.get(
    "/",
    readLimiter,
    auth,
    responseController.getResponses
);

// CREATE response action
router.post(
    "/",
    writeLimiter,
    auth,
    role("Analyst"),
    responseController.createResponse
);

// GET responses for incident
router.get(
    "/incident/:incidentId",
    readLimiter,
    auth,
    responseController.getResponsesByIncident
);

module.exports = router;