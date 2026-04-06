const express = require("express");
const router = express.Router();
const auth =require("../middleware/auth.middleware");
const role= require("../middleware/role.middleware");
const { writeLimiter } = require("../middleware/rateLimit.middleware");

const {assignAnalyst, assignRecordAnalyst} = require("../controllers/assignment.controller");

// Keep existing endpoint for compatibility
router.post("/assign", writeLimiter, auth, role(["Manager", "Administrator"]), assignAnalyst);
// New generic assignment endpoint
router.post("/v1/assignments", writeLimiter, auth, role(["Manager", "Administrator"]), assignRecordAnalyst);
module.exports = router;
