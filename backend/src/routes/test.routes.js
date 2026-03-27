const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");

router.get("/protected",auth,(req,res)=>{
    res.json({
        message: "You are authenticated",
        user: req.user
    });
});

router.get("/manager",auth,role("Manager"),(req,res)=>{
    res.json({message: "Only manager can access"});
});

module.exports = router;
