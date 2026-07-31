const assignmentService =
    require("../services/assignment.service");// this line imports the assignmentService module from the services directory. This module contains the business logic for assigning analysts to incidents, such as checking if the incident exists, verifying if the analyst is valid, and performing the assignment operation in the database. The assignmentService will be used in this controller to handle the logic related to assigning analysts to incidents when a request is made to the corresponding endpoint.

exports.assignAnalyst = async (
    req,
    res,
    next
) => {

    const {
        incident_id,
        analyst_id
    } = req.body;

    try {

        const result =
            await assignmentService.assignAnalyst(
                incident_id,
                analyst_id,
                req.user.user_id
            );

        res.json(result);

    } catch (err) {

        if (
            err.message === "Incident not found"
        ) {

            return res.status(404).json({
                message: err.message
            });
        }

        if (
            err.message === "Already assigned" ||
            err.message === "Analyst not found"
        ) {

            return res.status(400).json({
                message: err.message
            });
        }

        next(err);
    }
};