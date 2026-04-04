const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");

const { createUser, getUsers, deleteUser, getAnalysts } = require("../controllers/user.controller");

router.post("/users", auth, role("Administrator"), createUser);
router.get("/users", auth, role("Administrator"), getUsers);
router.delete("/users/:id", auth, role("Administrator"), deleteUser);
router.get("/analysts", auth, getAnalysts);

module.exports = router;
