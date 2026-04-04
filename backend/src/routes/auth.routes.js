//routes expose functionality,without routes -> frontend cant access backend,routes=entry point to ur system
const express= require("express");
const router = express.Router();
const { login }=require("../controllers/auth.controller");

router.post("/login",login);
module.exports=router;
