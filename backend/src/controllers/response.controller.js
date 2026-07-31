const responseService =
    require("../services/response.service");

// GET all responses
exports.getResponses = async (
    req,
    res,
    next
) => {

    try {

        const responses =
            await responseService.getResponses();

        res.json(responses);

    } catch (err) {

        next(err);
    }
};

// CREATE response
exports.createResponse = async (
    req,
    res,
    next
) => {

    try {

        const response =
            await responseService.createResponse(
                req.body
            );

        res.status(201).json(response);

    } catch (err) {

        next(err);
    }
};

// GET responses by incident
exports.getResponsesByIncident = async (
    req,
    res,
    next
) => {

    try {

        const responses =
            await responseService.getResponsesByIncident(
                req.params.incidentId
            );

        res.json(responses);

    } catch (err) {

        next(err);
    }
};