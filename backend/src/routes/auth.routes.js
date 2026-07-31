// routes expose backend functionality

const express = require("express");

const router = express.Router();

const {
    login
} = require("../controllers/auth.controller");

const {
    writeLimiter
} = require("../middleware/rateLimit.middleware");

// login
router.post(
    "/login",
    writeLimiter,
    login
);

module.exports = router;