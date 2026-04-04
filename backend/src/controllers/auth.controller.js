const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

exports.login = async (req,res) => {
    const {email,password} =req.body;

    try{
        const result = await pool.query(
            "SELECT * FROM app_user WHERE email = $1",
            [email]
        );
        if(result.rows.length == 0){
            return res.status(404).json({ message: "User not found" });
            }
        const user =result.rows[0];
        const isMatch = await bcrypt.compare(password,user.password);

        if(!isMatch){
            return res.status(401).json({message: "Invalid password"});
        }

        const token = jwt.sign(//after login server should not ask password again-jwt proof that user is authenticated
            {user_id: user.user_id,role: user.role},
            "secret_key",
            {expiresIn:"1h"}
        );
        res.json({token});
    }catch(err){
        console.error(err);
        res.status(500).json({message: "Server error"});
    }
};