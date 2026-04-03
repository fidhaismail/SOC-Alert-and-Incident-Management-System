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
