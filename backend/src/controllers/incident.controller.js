const incidentService = require('../services/incident.service');
const jwt = require("jsonwebtoken");

const getRequestUser = (req) => {
    if (req.user) {
        return req.user;
    }

    const token = req.headers?.authorization;
    const jwtSecret = process.env.JWT_SECRET;

    if (!token || !jwtSecret) {
        return null;
    }

    try {
        return jwt.verify(token, jwtSecret);
    } catch (err) {
        return null;
    }
};

exports.convertAlert = async (req, res) => {
    try {
        const alert_id = req.params.id;

        const incident = await incidentService.convertAlertToIncident(alert_id);

        res.status(201).json({
            message: "Incident created successfully",
            data: incident
        });

    } catch (err) {

        if (err.message === "Alert not found") {
            return res.status(404).json({ message: err.message });
        }

        res.status(400).json({
            message: err.message
        });
    }
};

exports.listIncidents = async (req, res) => {
    try {
        const user = getRequestUser(req);
        const incidents = await incidentService.listIncidents(user);
        res.status(200).json({
            message: "Incidents fetched successfully",
            data: incidents
        });
    } catch (err) {
        res.status(500).json({
            message: err.message
        });
    }
};

exports.getIncidentById = async (req, res) => {
    try {
        const incident = await incidentService.getIncidentById(req.params.id);
        res.status(200).json({
            message: "Incident fetched successfully",
            data: incident
        });
    } catch (err) {
        if (err.message === "Incident not found") {
            return res.status(404).json({ message: err.message });
        }
        res.status(500).json({ message: "Server error" });
    }
};

exports.assignAnalystToIncident = async (req,res) => {
    try {
        const {incident_id,analyst_id,manager_id}= req.body;
        const incident= await incidentService.getIncidentById(incident_id);
        
        if(!incident)
            return res.status(404).json({
                message: "Incident not found"
            });
            
        const resp= await incidentService.assignAnalystToIncident(incident_id,analyst_id,manager_id);
        res.status(201).json({
            message: "Analyst assigned successfully",
            data: resp
        });
     }
     catch(err){
        res.status(400).json({
            message:err.message
        });
    }
};
