const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const { writeLimiter, readLimiter } = require("../middleware/rateLimit.middleware");

const { createUser, getUsers, deleteUser, getAnalysts } = require("../controllers/user.controller");
const { updateUser } = require("../controllers/user.controller");

router.post("/", writeLimiter, auth, role("Administrator"), createUser);
router.get("/", readLimiter, auth, role("Administrator"), getUsers);
router.delete("/:id", writeLimiter, auth, role("Administrator"), deleteUser);
router.get("/analysts", readLimiter, auth, getAnalysts);
router.put("/:id", auth, role("Administrator"), updateUser);

module.exports = router;
