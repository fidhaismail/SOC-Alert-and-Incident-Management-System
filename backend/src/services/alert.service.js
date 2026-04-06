const alertModel = require('../models/alert.model');
const logModel = require('../models/log.model');
const resolveRole = require('../utils/resolveRole');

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

exports.listAlerts = async (user = {}) => {
    const { user_id, role } = user;
    const effectiveRole = await resolveRole(user_id, role);
    return alertModel.listAlerts({ user_id, role: effectiveRole });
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

exports.updateAlertStatus = async (id, status, user = {}) => {
    const allowedStatuses = ["New", "In Progress", "Closed"];
    if (!allowedStatuses.includes(status)) {
        throw new Error("Invalid alert status");
    }

    const alert = await alertModel.getAlertById(id);
    if (!alert) {
        throw new Error("Alert not found");
    }

    const { user_id, role } = user || {};
    const effectiveRole = await resolveRole(user_id, role);
    const isPrivileged = effectiveRole === "Manager" || effectiveRole === "Administrator";
    const isAllowedAnalyst = effectiveRole === "Analyst"
        && user_id
        && (Number(alert.created_by) === Number(user_id) || Number(alert.assigned_analyst_id) === Number(user_id));

    if (!isPrivileged && !isAllowedAnalyst) {
        throw new Error("Unauthorized to update this alert status");
    }

    const updatedAlert = await alertModel.updateAlertStatus(id, status);

    await logModel.insertLog({
        incident_id: alert.incident_id || null,
        user_id,
        action_type: "UPDATE_ALERT_STATUS",
        description: `Alert ${alert.alert_id} status changed from ${alert.status} to ${status}`
    });

    return updatedAlert;
};

    
    
