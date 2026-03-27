const jwt = require("jsonwebtoken"); //verify token
module.exports = (req,res,next)=> {
    const token = req.headers.authorization;

    if(!token){
        return res.status(401).json({message: "No token provided"});
    }
    try{
        const decoded = jwt.verify(token,"secret_key");
        req.user = decoded;//attach user info
        next();
    }catch(err){
        return res.status(401).json({message: "Invalid token"});
    }
};

