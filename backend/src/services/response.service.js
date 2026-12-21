const responseModel =
    require("../models/response.model");
const createServiceError = require("../utils/serviceError");

// GET all responses
exports.getResponses = async () => {

    return await responseModel.getResponses();
};

// CREATE response
exports.createResponse = async (
    data
) => {

    const {
        incident_id,
        action_type,
        action_description
    } = data;

    // validation
    if (
        !incident_id ||
        !action_type ||
        !action_description
    ) {

        throw createServiceError(
            "incident_id, action_type, and action_description are required",
            400
        );
    }

    return await responseModel.createResponse(
        incident_id,
        action_type,
        action_description
    );
};

// GET responses by incident
exports.getResponsesByIncident = async (
    incidentId
) => {

    return await responseModel.getResponsesByIncident(
        incidentId
    );
};