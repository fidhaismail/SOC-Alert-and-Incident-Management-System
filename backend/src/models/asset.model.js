const pool = require('../config/db');

// Create Asset
const createAsset = async (asset_id, asset_name, asset_type, ip_address, criticality) => {
  const query = `
    INSERT INTO assets (asset_id, asset_name, asset_type, ip_address, criticality)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;
  const values = [asset_id, asset_name, asset_type, ip_address, criticality];
  const result = await pool.query(query, values);
  return result.rows[0];
};

// Get All Assets
const getAllAssets = async () => {
  const result = await pool.query('SELECT * FROM assets ORDER BY asset_id;');
  return result.rows;
};

// Get Asset By ID
const getAssetById = async (assetId) => {
  const result = await pool.query(
    'SELECT * FROM assets WHERE asset_id = $1;',
    [assetId]
  );
  return result.rows[0];
};

// Update Asset
const updateAsset = async (assetId, asset_name, asset_type, ip_address, criticality) => {
  const query = `
    UPDATE assets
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
    'DELETE FROM assets WHERE asset_id = $1 RETURNING *;',
    [assetId]
  );
  return result.rows[0];
};

module.exports = {
  createAsset,
  getAllAssets,
  getAssetById,
  updateAsset,
  deleteAsset,
};