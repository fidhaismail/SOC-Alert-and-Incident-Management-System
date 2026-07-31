
const pool = require('../config/db');

// Create Asset
const createAsset = async (asset_name, asset_type, ip_address, criticality) => {
  const query = `
    INSERT INTO asset (asset_name, asset_type, ip_address, criticality)
    VALUES ($1, $2, $3, $4)
    RETURNING *;
  `;
  const values = [asset_name, asset_type, ip_address, criticality];
  const result = await pool.query(query, values);
  return result.rows[0];
};

// Get All Assets
const getAllAssets = async () => {
  const result = await pool.query('SELECT * FROM asset ORDER BY asset_id;');
  return result.rows;
};

// Get Asset By ID
const getAssetById = async (assetId) => {
  const result = await pool.query(
    'SELECT * FROM asset WHERE asset_id = $1;',
    [assetId]
  );
  return result.rows[0];
};

// Update Asset
const updateAsset = async (assetId, asset_name, asset_type, ip_address, criticality) => {
  const query = `
    UPDATE asset
    SET asset_name = $1, asset_type = $2, ip_address = $3, criticality = $4
    WHERE asset_id = $5
    RETURNING *;
  `;
  const values = [asset_name, asset_type, ip_address, criticality, assetId];
  const result = await pool.query(query, values);
  return result.rows[0];
};

// Delete Asset
const deleteAsset = async (assetId) => {
  const result = await pool.query(
    'DELETE FROM asset WHERE asset_id = $1 RETURNING *;',
    [assetId]
  );
  return result.rows[0];
};
// LINK asset to incident
const linkAssetToIncident = async (
    incident_id,
    asset_id
) => {

    const query = `
        INSERT INTO incident_asset (
            incident_id,
            asset_id
        )
        VALUES ($1, $2)
        RETURNING *;
    `;

    const values = [
        incident_id,
        asset_id
    ];

    const result =
        await pool.query(query, values);

    return result.rows[0];
};

// GET assets by incident
const getAssetsByIncident = async (
    incidentId
) => {

    const query = `
        SELECT a.*
        FROM incident_asset ia
        JOIN asset a
            ON a.asset_id = ia.asset_id
        WHERE ia.incident_id = $1
        ORDER BY a.asset_id
    `;

    const result = await pool.query(
        query,
        [incidentId]
    );

    return result.rows;
};

module.exports = {
  createAsset,
  getAllAssets,
  getAssetById,
  updateAsset,
  deleteAsset,
  linkAssetToIncident,
  getAssetsByIncident
};
