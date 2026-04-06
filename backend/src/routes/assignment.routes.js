const express = require("express");
const router = express.Router();
const auth =require("../middleware/auth.middleware");
const role= require("../middleware/role.middleware");

const {assignAnalyst, assignRecordAnalyst} = require("../controllers/assignment.controller");

// Keep existing endpoint for compatibility
router.post("/assign", auth, role(["Manager", "Administrator"]), assignAnalyst);
// New generic assignment endpoint
router.post("/v1/assignments", auth, role(["Manager", "Administrator"]), assignRecordAnalyst);
module.exports = router;
