const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const { writeLimiter } = require("../middleware/rateLimit.middleware");
const { unlockUser, triggerBackup } = require("../controllers/admin.controller");

router.put("/users/:id/unlock", writeLimiter, auth, role("Administrator"), unlockUser);
router.post("/backup", writeLimiter, auth, role("Administrator"), triggerBackup);

module.exports = router;
