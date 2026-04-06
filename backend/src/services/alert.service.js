const alertModel = require('../models/alert.model');
const logModel = require('../models/log.model');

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

exports.listAlerts = async (user) => {
    if (user?.role === "Analyst") {
        return alertModel.listAlertsForAnalyst(user.user_id);
    }
    return alertModel.listAlerts();
};

exports.assignIncidentToAlert = async (alert_id, incident_id, user) => {
    const alert = await alertModel.getAlertById(alert_id);
    if (!alert) {
        throw new Error("Alert not found");
    }
    if (user?.role === "Analyst" && alert.created_by !== user.user_id) {
        throw new Error("Access denied");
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

    
    
