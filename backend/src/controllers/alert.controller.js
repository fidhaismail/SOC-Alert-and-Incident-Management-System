const alertService = require('../services/alert.service');
const { validateId, validateText, validateEnum, ALERT_SEVERITIES } = require("../utils/validators");

exports.createAlert = async (req, res) => {
    try {
        validateEnum(req.body.severity, ALERT_SEVERITIES, "severity");
        const payload = {
            description: validateText(req.body.description, "description", 5, 2000),
            severity: req.body.severity,
            created_by: req.user.user_id
        };
        const alert = await alertService.createAlert(payload);

        res.status(201).json({
            message: "Alert created successfully",
            data: alert
        });

    } catch (err) {
        const status = err.message === "Alert not found" ? 404 : err.message === "Access denied" ? 403 : 400;
        res.status(status).json({
            message: err.message
        });
    }
};

exports.getAlertById = async(req, res) => {
    try {
        const id= validateId(req.params.id, "alert id");
        const alert= await alertService.getAlertById(id);
        res.status(200).json({
            message: "Alert Found",
            data: alert
        });
    } catch (err) {
        const status = err.message === "Alert not found" ? 404 : err.message === "Access denied" ? 403 : 400;
        res.status(status).json({
            message: err.message
        });
    }
};

exports.listAlerts = async (req, res) => {
    try {
        const alerts = await alertService.listAlerts(req.user);
        res.status(200).json({
            message: "Alerts fetched successfully",
            data: alerts
        });
    } catch (err) {
        res.status(500).json({
            message: err.message
        });
    }
};

exports.assignIncidentToAlert = async (req, res) => {
    try {
        const alert_id = validateId(req.body.alert_id, "alert id");
        const incident_id = validateId(req.body.incident_id, "incident id");
        
         if (!alert_id || !incident_id) {
            return res.status(400).json({
            message: "alert_id and incident_id required"
         });
        }

        await alertService.assignIncidentToAlert(alert_id, incident_id, req.user);
    
        res.status(200).json({
            message: "Incident linked successfully"
        });

    } catch (err) {
        res.status(404).json({
            message: err.message
        });
    }
};
