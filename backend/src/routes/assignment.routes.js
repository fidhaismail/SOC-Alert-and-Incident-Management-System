const express = require("express");

const router = express.Router();

const auth =
    require("../middleware/auth.middleware");

const role =
    require("../middleware/role.middleware");

const {
    writeLimiter
} = require("../middleware/rateLimit.middleware");

const {
    assignAnalyst
} = require("../controllers/assignment.controller");

// only manager can assign
router.post(
    "/assign",
    writeLimiter,
    auth,
    role("Manager"),
    assignAnalyst
);

module.exports = router;