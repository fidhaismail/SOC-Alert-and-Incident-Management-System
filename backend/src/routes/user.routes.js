const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");

const {createUser,getUsers,deleteUser}= require("../controllers/user.controller");

router.post("/users",auth,role("Administrator"),createUser);
module.exports = router;

router.get("/users",auth,role("Administrator"),getUsers);

router.delete("/users/:id",auth,role("Administrator"),deleteUser);