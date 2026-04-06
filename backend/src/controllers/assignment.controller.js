const pool = require("../config/db");
const logEntry = require("../utils/logger");
const { validateId } = require("../utils/validators");
exports.assignAnalyst = async (req,res) => {
    const incident_id = validateId(req.body.incident_id, "incident id");
    const analyst_id = validateId(req.body.analyst_id, "analyst id");
    
    try{
        //check if incident exists
        const incident = await pool.query(
            "SELECT * FROM incident WHERE incident_id = $1",
            [incident_id]
        );
        if(incident.rows.length==0){
            return res.status(404).json({message: "Incident not found"});
        }
        if(incident.rows[0].assigned_analyst_id){
            return res.status(400).json({message:"Already assigned"});
        }
        const analyst = await pool.query(
            "SELECT * FROM app_user WHERE user_id = $1 AND role = 'Analyst'",[analyst_id]
        );
        if(analyst.rows.length==0){
            return res.status(400).json({message:"Analyst not found"});
        }
        //assign analyst
        await pool.query(
            "UPDATE incident SET assigned_analyst_id = $1 WHERE incident_id = $2",
            [analyst_id,incident_id]
        );
        await logEntry(req.user.user_id, incident_id, "ASSIGN", "Assigned analyst");

        res.json({message : "Analyst assigned successfully"});
    }catch(err){
        console.error(err);
        res.status(400).json({message: err.message || "Invalid request"});
    }
};
