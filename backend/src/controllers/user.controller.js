const pool = require("../config/db");
const bcrypt = require("bcrypt");

exports.createUser = async (req,res)=> {
    const {user_name , email,password,role} = req.body;
    try{
        const existing = await pool.query(
            "SELECT * FROM app_user WHERE email = $1",
            [email]
        );
        if(existing.rows.length > 0){
            return res.status(400).json({message: "Email already exists"});
        }
        //hash password
        const hashedPassword = await bcrypt.hash(password,10);
        //insert user
        await pool.query(
            "INSERT INTO app_user (user_name,email,password,role) VALUES ($1,$2,$3,$4)",
            [user_name,email,hashedPassword,role]
        );
        await logEntry(req.user.user_id,null,"CREATE_USER","Admin created user");//recordingS all the things u did
        res.json({message: "User created successfully"});
    }catch(err){
        console.error(err);
        res.status(500).json({message:"Server error"});
    }
};

exports.getUsers = async (req,res) => {
    try{
        const result = await pool.query(
            "SELECT user_id,user_name,email,role FROM app_user"
        );
        res.json(result.rows);
    }catch(err){
        console.error(err);
        res.status(500).json({ message: "Server error"});
    }
};

exports.deleteUser = async (req,res) => {
    const {id} = req.params;
    try{
        await pool.query("DELETE FROM app_user WHERE user_id = $1",[id]);
        res.json({message: "User deleted"});
    }catch (err){
        res.status(500).json({message: "Server error"});
    }
};