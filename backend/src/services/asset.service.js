const assetModel =
    require("../models/asset.model");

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

        throw new Error(
            "asset_name, asset_type and criticality are required"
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

        throw new Error(
            "incident_id and asset_id are required"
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