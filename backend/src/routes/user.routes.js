const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const { writeLimiter, readLimiter } = require("../middleware/rateLimit.middleware");

const { createUser, getUsers, deleteUser, getAnalysts } = require("../controllers/user.controller");

router.post("/users", writeLimiter, auth, role("Administrator"), createUser);
router.get("/users", readLimiter, auth, role("Administrator"), getUsers);
router.delete("/users/:id", writeLimiter, auth, role("Administrator"), deleteUser);
router.get("/analysts", readLimiter, auth, getAnalysts);

module.exports = router;
