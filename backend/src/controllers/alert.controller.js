const alertService = require('../services/alert.service');
const jwt = require("jsonwebtoken");

const getRequestUser = (req) => {
    if (req.user) {
        return req.user;
    }

    const token = req.headers?.authorization;
    const jwtSecret = process.env.JWT_SECRET;

    if (!token || !jwtSecret) {
        return null;
    }

    try {
        return jwt.verify(token, jwtSecret);
    } catch (err) {
        return null;
    }
};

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

exports.getAlertById = async(req, res) => {
    try {
        const id= req.params.id;
        const alert= await alertService.getAlertById(id);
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

exports.listAlerts = async (req, res) => {
    try {
        const user = getRequestUser(req);
        const alerts = await alertService.listAlerts(user);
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
        const { alert_id, incident_id } = req.body;
        
         if (!alert_id || !incident_id) {
            return res.status(400).json({
            message: "alert_id and incident_id required"
         });
        }

        await alertService.assignIncidentToAlert(alert_id, incident_id);
    
        res.status(200).json({
            message: "Incident linked successfully"
        });

    } catch (err) {
        res.status(404).json({
            message: err.message
        });
    }
};
