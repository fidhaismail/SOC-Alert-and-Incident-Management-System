const assetService =
    require("../services/asset.service");

// GET all assets
exports.getAllAssets = async (
    req,
    res,
    next
) => {

    try {

        const assets =
            await assetService.getAllAssets();

        res.json(assets);

    } catch (err) {

        next(err);
    }
};

// CREATE asset
exports.createAsset = async (
    req,
    res,
    next
) => {

    try {

        const asset =
            await assetService.createAsset(
                req.body
            );

        res.status(201).json(asset);

    } catch (err) {

        next(err);
    }
};

// LINK asset to incident
exports.linkAssetToIncident = async (
    req,
    res,
    next
) => {

    try {

        const result =
            await assetService.linkAssetToIncident(
                req.body
            );

        res.status(201).json(result);

    } catch (err) {

        next(err);
    }
};

// GET assets by incident
exports.getAssetsByIncident = async (
    req,
    res,
    next
) => {

    try {

        const assets =
            await assetService.getAssetsByIncident(
                req.params.incidentId
            );

        res.json(assets);

    } catch (err) {

        next(err);
    }
};