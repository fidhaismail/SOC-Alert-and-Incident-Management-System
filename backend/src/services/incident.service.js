const alertModel = require('../models/alert.model');
const incidentModel = require('../models/incident.model');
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

exports.listIncidents = async (user = {}) => {
    const { user_id, role } = user;
    const effectiveRole = await resolveRole(user_id, role);
    return incidentModel.listIncidents({ user_id, role: effectiveRole });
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
   
