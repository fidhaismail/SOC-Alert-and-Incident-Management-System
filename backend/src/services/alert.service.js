const alertModel = require('../models/alert.model');
const logModel = require('../models/log.model');
const db = require('../config/db');

const resolveRole = async (user_id, role) => {
    if (!user_id) {
        return role;
    }

    const result = await db.query(
        'SELECT role FROM app_user WHERE user_id = $1',
        [user_id]
    );

    return result.rows[0]?.role || role;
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

    
    
