const alertModel = require('../models/alert.model');
const logModel = require('../models/log.model');
const VALID_ALERT_STATUSES = ["New", "In Progress", "Closed"];

const createServiceError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

exports.createAlert = async (data) => {

    if (!data.description || !data.severity || !data.created_by)
        throw new Error("Missing required fields");
        
    const alert = {
        description: data.description, 
        severity: data.severity, 
        status: "New", 
        timestamp: new Date(), 
        created_by: data.created_by 
        };
        
    const newAlert = await alertModel.insertAlert(alert); 
    
    await logModel.insertLog({
        incident_id: null,
        user_id: data.created_by,
        action_type: "CREATE_ALERT",
        description: `Alert ${newAlert.alert_id} created`
    });

    return newAlert;
}; 


exports.getAlertById = async (id) => {
    const alert = await alertModel.getAlertById(id);

    if (!alert) {
        throw new Error("Alert not found");
    }

    return alert;
};

exports.listAlerts = async () => {
    return alertModel.listAlerts();
};

exports.assignIncidentToAlert = async (alert_id, incident_id) => {
    const alert = await alertModel.getAlertById(alert_id);
    if (!alert) {
        throw new Error("Alert not found");
    }
    const res = await alertModel.assignIncidentToAlert(alert_id, incident_id);

    await logModel.insertLog({
        incident_id,
        user_id: alert.created_by,
        action_type: "LINK_ALERT_INCIDENT",
        description: `Alert ${alert_id} linked to Incident 
        ${incident_id}`
    });
    return res;
};

exports.updateAlertStatus = async (alert_id, status, user) => {
    if (!status) {
        throw createServiceError("Status is required", 400);
    }

    if (!VALID_ALERT_STATUSES.includes(status)) {
        throw createServiceError("Invalid alert status", 400);
    }

    const alert = await alertModel.getAlertWithAssignment(alert_id);
    if (!alert) {
        throw createServiceError("Alert not found", 404);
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

    if (isAnalyst) {
        const isCreator = Number(alert.created_by) === Number(user.user_id);
        const isAssigned = Number(alert.assigned_analyst_id) === Number(user.user_id);
        if (!isCreator && !isAssigned) {
            throw createServiceError("Access denied", 403);
        }
    }

    const oldStatus = alert.status;
    const updatedAlert = await alertModel.updateAlertStatus(alert_id, status);

    await logModel.insertLog({
        incident_id: updatedAlert.incident_id || null,
        user_id: user.user_id,
        action_type: "UPDATE_ALERT_STATUS",
        description: `Alert ${alert_id} status changed from ${oldStatus} to ${status}`
    });

    return updatedAlert;
};
    
    
