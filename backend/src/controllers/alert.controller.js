const alertService = require('../services/alert.service');

exports.createAlert = async (req, res) => {
    try {
        const alert = await alertService.createAlert(req.body);

        res.status(201).json({
            message: "Alert created successfully",
            data: alert
        });

    } catch (err) {
        res.status(400).json({
            message: err.message
        });
    }
};

exports.getAlertById = async(req, res) => (
    try {
        const alert= await alertService.getAlertById(req.body);
        res.status(200).json({
            message: "Alert Found",
            data: alert
        });
    } catch (err) {
        res.status(404).json({
            message: err.message
        });
    }
};

exports.assignIncidentToAlert = async (req, res) => {
    try {
        const { alert_id, incident_id } = req.body;

        await alertService.assignIncidentToAlert(alert_id, incident_id);
        
        if (!alert_id || !incident_id) {
            return res.status(400).json({
            message: "alert_id and incident_id required"
         });
        }
        res.status(200).json({
            message: "Incident linked successfully"
        });

    } catch (err) {
        res.status(404).json({
            message: err.message
        });
    }
};
