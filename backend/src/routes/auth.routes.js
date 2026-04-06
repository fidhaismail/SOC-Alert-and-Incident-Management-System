//routes expose functionality,without routes -> frontend cant access backend,routes=entry point to ur system
const express= require("express");
const router = express.Router();
const { login }=require("../controllers/auth.controller");
const { writeLimiter } = require("../middleware/rateLimit.middleware");

router.post("/login", writeLimiter, login);
module.exports=router;
