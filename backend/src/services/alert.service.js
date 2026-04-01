const alertModel = require('../models/alert.model');

exports.createAlert = async (data) => {
    if (!data.description || !data.severity || !data.created_by)
        throw new Error("Missing required fields");
    const alert = {
        description: data.description, 
        severity: data.severity, 
        status: "Open", 
        timestamp: new Date(), 
        created_by: data.created_by 
        };
    return await alertModel.insertAlert(alert); 
}; 
