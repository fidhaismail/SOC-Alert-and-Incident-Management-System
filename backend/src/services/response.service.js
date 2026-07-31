const responseModel =
    require("../models/response.model");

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

        throw new Error(
            "incident_id, action_type, and action_description are required"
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