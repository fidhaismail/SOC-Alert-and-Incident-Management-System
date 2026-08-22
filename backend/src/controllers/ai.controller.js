const alertModel = require('../models/alert.model');
const incidentModel = require('../models/incident.model');
const assetModel = require('../models/asset.model');
const responseModel = require('../models/response.model');
const logModel = require('../models/log.model');
const aiService = require('../services/ai.service');

exports.analyzeAlert = async (req, res) => {
  try {
    const alertId = parseInt(req.params.id, 10);
    if (isNaN(alertId) || alertId <= 0) {
      return res.status(400).json({
        message: 'Invalid alert ID'
      });
    }

    const alert = await alertModel.getAlertById(alertId);
    if (!alert) {
      return res.status(404).json({
        message: 'Alert not found'
      });
    }

    const analysis = await aiService.analyzeAlert(alert);

    // Audit log the AI triage operation
    if (req.user && req.user.user_id) {
      try {
        await logModel.insertLog({
          incident_id: alert.incident_id || null,
          user_id: req.user.user_id,
          action_type: 'AI_ANALYZE_ALERT',
          description: `AI triage performed for Alert #${alertId} (Threat: ${analysis.threatType}, Severity: ${analysis.severity}, Risk: ${analysis.riskScore})`
        });
      } catch (logErr) {
        console.error('Failed to write AI audit log:', logErr.message);
      }
    }

    return res.status(200).json({
      message: 'Alert analyzed successfully',
      data: analysis
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      message: err.message
    });
  }
};

exports.analyzeIncident = async (req, res) => {
  try {
    const incidentId = parseInt(req.params.id, 10);
    if (isNaN(incidentId) || incidentId <= 0) {
      return res.status(400).json({
        message: 'Invalid incident ID'
      });
    }

    const incident = await incidentModel.getIncidentById(incidentId);
    if (!incident) {
      return res.status(404).json({
        message: 'Incident not found'
      });
    }

    // Fetch related alerts, affected assets, and recorded responses in parallel
    const [alerts, assets, responses] = await Promise.all([
      alertModel.getAlertsByIncidentId(incidentId).catch(() => []),
      assetModel.getAssetsByIncident(incidentId).catch(() => []),
      responseModel.getResponsesByIncident(incidentId).catch(() => [])
    ]);

    const analysis = await aiService.analyzeIncident({
      incident,
      alerts,
      assets,
      responses
    });

    // Audit log the AI incident intelligence operation
    if (req.user && req.user.user_id) {
      try {
        await logModel.insertLog({
          incident_id: incidentId,
          user_id: req.user.user_id,
          action_type: 'AI_ANALYZE_INCIDENT',
          description: `AI incident intelligence analysis performed for Incident #${incidentId}`
        });
      } catch (logErr) {
        console.error('Failed to write AI audit log:', logErr.message);
      }
    }

    return res.status(200).json({
      message: 'Incident analyzed successfully',
      data: analysis
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      message: err.message
    });
  }
};

