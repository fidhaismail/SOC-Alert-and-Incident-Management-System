const alertModel = require('../models/alert.model');
const incidentModel = require('../models/incident.model');
const logModel = require('../models/log.model');
const VALID_INCIDENT_STATUSES = ["Open", "In Progress", "Resolved", "Closed"];

const createServiceError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

exports.convertAlertToIncident = async (alert_id) => {
    const alert = await alertModel.getAlertById(alert_id);
    if (!alert) {
        throw new Error("Alert not found");
    }

    const incident = {
        title: alert.alert_description,
        incident_status: "Open",
        priority: alert.severity_level,
        timestamp: new Date()
    };

    const newIncident = await incidentModel.insertIncident(incident);

    await alertModel.assignIncidentToAlert(alert_id, newIncident.incident_id);

    await logModel.insertLog({
        incident_id: newIncident.incident_id,
        user_id: alert.created_by,
        action_type: "CREATE_INCIDENT",
        description: `Incident ${newIncident.incident_id} created`
    });

    return newIncident;
};

exports.getIncidentById = async (id) => {
    const incident = await incidentModel.getIncidentById(id);

    if (!incident) {
        throw new Error("Incident not found");
    }

    return incident;
};

exports.listIncidents = async () => {
    return incidentModel.listIncidents();
};

exports.assignAnalystToIncident = async (incident_id,analyst_id,manager_id) =>{
    const incident= await incidentModel.getIncidentById(incident_id);
    
    if(!incident)
        throw new Error("Incident not found");
    
    const result= await incidentModel.assignAnalystToIncident(incident_id,analyst_id);
    
    await logModel.insertLog({
        incident_id: incident_id,
        user_id: manager_id,
        action_type: "ASSIGN_ANALYST",
        description: `Analyst ${analyst_id} assigned to incident ${incident_id}`
    });
    
    return result;
};

exports.updateIncidentStatus = async (incident_id, status, user) => {
    if (!status) {
        throw createServiceError("Status is required", 400);
    }

    if (!VALID_INCIDENT_STATUSES.includes(status)) {
        throw createServiceError("Invalid incident status", 400);
    }

    const incident = await incidentModel.getIncidentById(incident_id);
    if (!incident) {
        throw createServiceError("Incident not found", 404);
    }

    if (!user || !user.role || !user.user_id) {
        throw createServiceError("Unauthorized", 401);
    }

    const isAnalyst = user.role === "Analyst";
    const isManager = user.role === "Manager";
    const isAdministrator = user.role === "Administrator";

    if (!isAnalyst && !isManager && !isAdministrator) {
        throw createServiceError("Access denied", 403);
    }

    if (isAnalyst && Number(incident.assigned_analyst_id) !== Number(user.user_id)) {
        throw createServiceError("Access denied", 403);
    }

    const oldStatus = incident.incident_status;
    const updatedIncident = await incidentModel.updateIncidentStatus(incident_id, status);

    await logModel.insertLog({
        incident_id: updatedIncident.incident_id,
        user_id: user.user_id,
        action_type: "UPDATE_INCIDENT_STATUS",
        description: `Incident ${incident_id} status changed from ${oldStatus} to ${status}`
    });

    return updatedIncident;
};
   
