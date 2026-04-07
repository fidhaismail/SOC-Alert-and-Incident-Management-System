const incidentService = require('../services/incident.service');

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
        const incidents = await incidentService.listIncidents();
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

exports.updateIncidentStatus = async (req, res) => {
    try {
        const updatedIncident = await incidentService.updateIncidentStatus(
            req.params.id,
            req.body.status,
            req.user
        );
        res.status(200).json({
            message: "Incident status updated successfully",
            data: updatedIncident
        });
    } catch (err) {
        res.status(err.statusCode || 500).json({
            message: err.message
        });
    }
};
