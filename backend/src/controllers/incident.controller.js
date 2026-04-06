const incidentService = require('../services/incident.service');
const {
    validateId,
} = require("../utils/validators");

exports.convertAlert = async (req, res) => {
    try {
        const alert_id = validateId(req.params.id, "alert id");

        const incident = await incidentService.convertAlertToIncident(alert_id, req.user);

        res.status(201).json({
            message: "Incident created successfully",
            data: incident
        });

    } catch (err) {

        if (err.message === "Access denied") {
            return res.status(403).json({ message: err.message });
        }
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
        const incidents = await incidentService.listIncidents(req.user);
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
        const incidentId = validateId(req.params.id, "incident id");
        const incident = await incidentService.getIncidentById(incidentId);
        if (req.user.role === "Analyst" && incident.assigned_analyst_id !== req.user.user_id) {
            return res.status(403).json({ message: "Access denied" });
        }
        res.status(200).json({
            message: "Incident fetched successfully",
            data: incident
        });
    } catch (err) {
        if (err.message === "Access denied") {
            return res.status(403).json({ message: err.message });
        }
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
