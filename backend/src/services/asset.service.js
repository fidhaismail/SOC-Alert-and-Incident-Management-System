const assetModel =
    require("../models/asset.model");
const createServiceError = require("../utils/serviceError");
const VALID_CRITICALITIES = ["Low", "Medium", "High", "Critical"];

// CREATE asset
exports.createAsset = async (data) => {

    const {
        asset_name,
        asset_type,
        ip_address,
        criticality
    } = data;

    // validation
    if (
        !asset_name ||
        !asset_type ||
        !criticality
    ) {

        throw createServiceError(
            "asset_name, asset_type and criticality are required",
            400
        );
    }

    if (!VALID_CRITICALITIES.includes(criticality)) {
        throw createServiceError(
            "criticality must be one of Low, Medium, High, Critical",
            400
        );
    }

    return await assetModel.createAsset(
        asset_name,
        asset_type,
        ip_address,
        criticality
    );
};

// GET all assets
exports.getAllAssets = async () => {

    return await assetModel.getAllAssets();
};

// LINK asset to incident
exports.linkAssetToIncident = async (
    data
) => {

    const {
        incident_id,
        asset_id
    } = data;

    if (!incident_id || !asset_id) {

        throw createServiceError(
            "incident_id and asset_id are required",
            400
        );
    }

    return await assetModel.linkAssetToIncident(
        incident_id,
        asset_id
    );
};

// GET assets by incident
exports.getAssetsByIncident = async (
    incidentId
) => {

    return await assetModel.getAssetsByIncident(
        incidentId
    );
};