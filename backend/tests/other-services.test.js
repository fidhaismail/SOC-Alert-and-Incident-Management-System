jest.mock('../src/models/asset.model');
jest.mock('../src/models/response.model');
jest.mock('../src/models/assignment.model');
jest.mock('../src/models/user.model');
jest.mock('../src/models/log.model');
jest.mock('bcrypt');

const assetModel = require('../src/models/asset.model');
const responseModel = require('../src/models/response.model');
const assignmentModel = require('../src/models/assignment.model');
const userModel = require('../src/models/user.model');
const logModel = require('../src/models/log.model');
const bcrypt = require('bcrypt');

const assetService = require('../src/services/asset.service');
const responseService = require('../src/services/response.service');
const assignmentService = require('../src/services/assignment.service');
const userService = require('../src/services/user.service');

describe('asset service', () => {
  beforeEach(() => jest.clearAllMocks());

  test('createAsset requires name, type and criticality', async () => {
    await expect(assetService.createAsset({ asset_name: 'Server' }))
      .rejects.toThrow('asset_name, asset_type and criticality are required');
    expect(assetModel.createAsset).not.toHaveBeenCalled();
  });

  test('createAsset delegates valid input', async () => {
    assetModel.createAsset.mockResolvedValue({ asset_id: 1, asset_name: 'Server' });
    const result = await assetService.createAsset({
      asset_name: 'Server', asset_type: 'VM', ip_address: '10.0.0.1', criticality: 'High',
    });
    expect(result).toEqual({ asset_id: 1, asset_name: 'Server' });
    expect(assetModel.createAsset).toHaveBeenCalledWith('Server', 'VM', '10.0.0.1', 'High');
  });

  test('linkAssetToIncident validates ids and delegates', async () => {
    await expect(assetService.linkAssetToIncident({ incident_id: 1 }))
      .rejects.toThrow('incident_id and asset_id are required');
    assetModel.linkAssetToIncident.mockResolvedValue({ incident_id: 1, asset_id: 2 });
    await expect(assetService.linkAssetToIncident({ incident_id: 1, asset_id: 2 }))
      .resolves.toEqual({ incident_id: 1, asset_id: 2 });
  });

  test('getAllAssets and getAssetsByIncident delegate', async () => {
    assetModel.getAllAssets.mockResolvedValue([{ asset_id: 1 }]);
    assetModel.getAssetsByIncident.mockResolvedValue([{ asset_id: 2 }]);
    await expect(assetService.getAllAssets()).resolves.toEqual([{ asset_id: 1 }]);
    await expect(assetService.getAssetsByIncident(5)).resolves.toEqual([{ asset_id: 2 }]);
  });
});

describe('response service', () => {
  beforeEach(() => jest.clearAllMocks());

  test('createResponse validates required fields', async () => {
    await expect(responseService.createResponse({ incident_id: 1 }))
      .rejects.toThrow('incident_id, action_type, and action_description are required');
    expect(responseModel.createResponse).not.toHaveBeenCalled();
  });

  test('createResponse delegates valid input and list methods delegate', async () => {
    responseModel.createResponse.mockResolvedValue({ action_id: 1 });
    await expect(responseService.createResponse({
      incident_id: 1, action_type: 'ISOLATE', action_description: 'Host isolated',
    })).resolves.toEqual({ action_id: 1 });
    expect(responseModel.createResponse).toHaveBeenCalledWith(1, 'ISOLATE', 'Host isolated');

    responseModel.getResponses.mockResolvedValue([{ action_id: 1 }]);
    responseModel.getResponsesByIncident.mockResolvedValue([{ action_id: 2 }]);
    await expect(responseService.getResponses()).resolves.toEqual([{ action_id: 1 }]);
    await expect(responseService.getResponsesByIncident(3)).resolves.toEqual([{ action_id: 2 }]);
  });
});

describe('assignment service', () => {
  beforeEach(() => jest.clearAllMocks());

  test('rejects missing incident', async () => {
    assignmentModel.getIncidentById.mockResolvedValue(null);
    await expect(assignmentService.assignAnalyst(1, 2, 3)).rejects.toThrow('Incident not found');
  });

  test('rejects an already assigned incident', async () => {
    assignmentModel.getIncidentById.mockResolvedValue({ incident_id: 1, assigned_analyst_id: 9 });
    await expect(assignmentService.assignAnalyst(1, 2, 3)).rejects.toThrow('Already assigned');
  });

  test('rejects an analyst that does not exist', async () => {
    assignmentModel.getIncidentById.mockResolvedValue({ incident_id: 1, assigned_analyst_id: null });
    assignmentModel.getAnalystById.mockResolvedValue(null);
    await expect(assignmentService.assignAnalyst(1, 2, 3)).rejects.toThrow('Analyst not found');
  });

  test('assigns an analyst and writes a log entry', async () => {
    assignmentModel.getIncidentById.mockResolvedValue({ incident_id: 1, assigned_analyst_id: null });
    assignmentModel.getAnalystById.mockResolvedValue({ user_id: 2, role: 'Analyst' });
    assignmentModel.assignAnalyst.mockResolvedValue(undefined);

    await expect(assignmentService.assignAnalyst(1, 2, 3))
      .resolves.toEqual({ message: 'Analyst assigned successfully' });
    expect(assignmentModel.assignAnalyst).toHaveBeenCalledWith(2, 1);
    expect(logModel.insertLog).toHaveBeenCalledWith(expect.objectContaining({
      incident_id: 1, user_id: 3, action_type: 'ASSIGN',
    }));
  });
});

describe('user service', () => {
  beforeEach(() => jest.clearAllMocks());

  test('createUser rejects duplicate email', async () => {
    userModel.getUserByEmail.mockResolvedValue({ user_id: 1 });
    await expect(userService.createUser({
      user_name: 'a', email: 'dup@example.test', password: 'x', role: 'Analyst',
    }, 1)).rejects.toThrow('Email already exists');
    expect(bcrypt.hash).not.toHaveBeenCalled();
  });

  test('createUser hashes password, creates user and logs it', async () => {
    userModel.getUserByEmail.mockResolvedValue(null);
    bcrypt.hash.mockResolvedValue('hashed-password');
    userModel.createUser.mockResolvedValue(undefined);

    await expect(userService.createUser({
      user_name: 'new', email: 'new@example.test', password: 'plain', role: 'Analyst',
    }, 1)).resolves.toEqual({ message: 'User created successfully' });

    expect(bcrypt.hash).toHaveBeenCalledWith('plain', 10);
    expect(userModel.createUser).toHaveBeenCalledWith('new', 'new@example.test', 'hashed-password', 'Analyst');
    expect(logModel.insertLog).toHaveBeenCalledWith(expect.objectContaining({
      user_id: 1, action_type: 'CREATE_USER',
    }));
  });

  test('getUsers, getAnalysts and deleteUser delegate', async () => {
    userModel.getUsers.mockResolvedValue([{ user_id: 1 }]);
    userModel.getAnalysts.mockResolvedValue([{ user_id: 2 }]);
    userModel.deleteUser.mockResolvedValue(undefined);

    await expect(userService.getUsers()).resolves.toEqual([{ user_id: 1 }]);
    await expect(userService.getAnalysts()).resolves.toEqual([{ user_id: 2 }]);
    await expect(userService.deleteUser(3)).resolves.toEqual({ message: 'User deleted' });
    expect(userModel.deleteUser).toHaveBeenCalledWith(3);
  });

  test('updateUser throws when user is missing and logs a successful update', async () => {
    userModel.updateUser.mockResolvedValueOnce(undefined);
    await expect(userService.updateUser(99, { user_name: 'x', email: 'x@test', role: 'Analyst' }, 1))
      .rejects.toThrow('User not found');

    const updated = { user_id: 2, user_name: 'x', email: 'x@test', role: 'Manager' };
    userModel.updateUser.mockResolvedValueOnce(updated);
    await expect(userService.updateUser(2, { user_name: 'x', email: 'x@test', role: 'Manager' }, 1))
      .resolves.toEqual({ message: 'User updated successfully', user: updated });
    expect(logModel.insertLog).toHaveBeenCalledWith(expect.objectContaining({
      user_id: 1, action_type: 'UPDATE_USER',
    }));
  });
});
