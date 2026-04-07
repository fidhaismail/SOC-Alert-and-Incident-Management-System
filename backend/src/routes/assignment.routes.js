const express = require("express");
const router = express.Router();
const auth =require("../middleware/auth.middleware");
const role= require("../middleware/role.middleware");
const { writeLimiter } = require("../middleware/rateLimit.middleware");

const {assignAnalyst} = require("../controllers/assignment.controller");

// Backward-compatible assignment endpoint
router.post("/assign",writeLimiter,auth,role(["Manager","Administrator"]),assignAnalyst);

// SRS assignment endpoint
router.post("/v1/assignments",writeLimiter,auth,role(["Manager","Administrator"]),assignAnalyst);
module.exports = router;
