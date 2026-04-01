const alertModel = require('../models/alert.model');
const incidentModel = require('../models/incident.model');

exports.convertAlertToIncident = async (alert_id) => {

    const alert = await alertModel.getAlertById(alert_id);
    if (!alert) {
        throw new Error("Alert not found");
    }

    const incident = {
        title: alert.alert_description,
        status: "Open",
        priority: alert.severity_level,
        timestamp: new Date()
    };

    const newIncident = await incidentModel.insertIncident(incident);
    
    await logModel.insertLog({
        incident_id: newIncident.incident_id,
        user_id: data.created_by,
        action_type: "CREATE_INCIDENT",
        description: `Incident ${newIncident.incident_id} created`
    });
    
    return newIncident;
};
