const assignmentModel =
    require("../models/assignment.model");

const logModel =
    require("../models/log.model");

exports.assignAnalyst = async (
    incident_id,
    analyst_id,
    manager_id
) => {

    // check incident
    const incident =
        await assignmentModel.getIncidentById(
            incident_id
        );

    if (!incident) {

        throw new Error(
            "Incident not found"
        );
    }

    // already assigned
    if (incident.assigned_analyst_id) {

        throw new Error(
            "Already assigned"
        );
    }

    // check analyst
    const analyst =
        await assignmentModel.getAnalystById(
            analyst_id
        );

    if (!analyst) {

        throw new Error(
            "Analyst not found"
        );
    }

    // assignment
    await assignmentModel.assignAnalyst(
        analyst_id,
        incident_id
    );

    // logging
 await logModel.insertLog({
    incident_id,
    user_id: manager_id,
    action_type: "ASSIGN",
    description: "Assigned analyst"
});

    return {
        message:
            "Analyst assigned successfully"
    };
};