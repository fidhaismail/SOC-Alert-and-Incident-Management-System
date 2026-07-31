const express = require("express");

const router = express.Router();

const assetController =
    require("../controllers/asset.controller");

const {
    writeLimiter,
    readLimiter
} = require("../middleware/rateLimit.middleware");

const auth =
    require("../middleware/auth.middleware");

const role =
    require("../middleware/role.middleware");

// GET all assets
router.get(
    "/",
    readLimiter,
    assetController.getAllAssets
);

// CREATE asset
router.post(
    "/",
    writeLimiter,
    auth,
    role("Analyst"),
    assetController.createAsset
);

// LINK asset to incident
router.post(
    "/link-incident",
    writeLimiter,
    auth,
    role("Analyst"),
    assetController.linkAssetToIncident
);

// GET assets linked to incident
router.get(
    "/incident/:incidentId",
    readLimiter,
    auth,
    assetController.getAssetsByIncident
);

module.exports = router;