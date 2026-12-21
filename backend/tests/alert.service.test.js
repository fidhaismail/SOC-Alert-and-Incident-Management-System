jest.mock('../src/models/alert.model');
jest.mock('../src/models/log.model');

const alertModel = require('../src/models/alert.model');
const logModel = require('../src/models/log.model');
const alertService = require('../src/services/alert.service');

describe('alert service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('createAlert rejects missing required fields', async () => {
    await expect(alertService.createAlert({ description: 'x', severity: 'Low' }))
      .rejects.toThrow('Missing required fields');
    expect(alertModel.insertAlert).not.toHaveBeenCalled();
  });

  test('createAlert inserts a New alert and writes an audit log', async () => {
    alertModel.insertAlert.mockResolvedValue({ alert_id: 10, status: 'New' });

    const result = await alertService.createAlert({
      description: 'Suspicious login',
      severity: 'High',
      created_by: 3,
    });

    expect(result).toEqual({ alert_id: 10, status: 'New' });
    expect(alertModel.insertAlert).toHaveBeenCalledWith(expect.objectContaining({
      description: 'Suspicious login',
      severity: 'High',
      status: 'New',
      created_by: 3,
    }));
    expect(logModel.insertLog).toHaveBeenCalledWith(expect.objectContaining({
      incident_id: null,
      user_id: 3,
      action_type: 'CREATE_ALERT',
    }));
  });

  test('getAlertById returns an alert or throws when missing', async () => {
    alertModel.getAlertById.mockResolvedValueOnce({ alert_id: 1 });
    await expect(alertService.getAlertById(1)).resolves.toEqual({ alert_id: 1 });

    alertModel.getAlertById.mockResolvedValueOnce(null);
    await expect(alertService.getAlertById(999)).rejects.toThrow('Alert not found');
  });

  test('listAlerts delegates to the model', async () => {
    alertModel.listAlerts.mockResolvedValue([{ alert_id: 1 }]);
    await expect(alertService.listAlerts()).resolves.toEqual([{ alert_id: 1 }]);
  });

  test('assignIncidentToAlert validates the alert and logs the link', async () => {
    alertModel.getAlertById.mockResolvedValueOnce(null);
    await expect(alertService.assignIncidentToAlert(1, 2)).rejects.toThrow('Alert not found');

    alertModel.getAlertById.mockResolvedValueOnce({ alert_id: 1, created_by: 4 });
    alertModel.assignIncidentToAlert.mockResolvedValue(undefined);
    await alertService.assignIncidentToAlert(1, 2);

    expect(alertModel.assignIncidentToAlert).toHaveBeenCalledWith(1, 2);
    expect(logModel.insertLog).toHaveBeenCalledWith(expect.objectContaining({
      incident_id: 2,
      user_id: 4,
      action_type: 'LINK_ALERT_INCIDENT',
    }));
  });

  describe('updateAlertStatus', () => {
    const alert = {
      alert_id: 1,
      status: 'New',
      created_by: 3,
      assigned_analyst_id: 4,
      incident_id: 8,
    };

    test('rejects missing or invalid status', async () => {
      await expect(alertService.updateAlertStatus(1, '', { user_id: 1, role: 'Manager' }))
        .rejects.toMatchObject({ message: 'Status is required', statusCode: 400 });
      await expect(alertService.updateAlertStatus(1, 'Bogus', { user_id: 1, role: 'Manager' }))
        .rejects.toMatchObject({ message: 'Invalid alert status', statusCode: 400 });
    });

    test('returns 404 when the alert does not exist', async () => {
      alertModel.getAlertWithAssignment.mockResolvedValue(null);
      await expect(alertService.updateAlertStatus(1, 'Closed', { user_id: 1, role: 'Manager' }))
        .rejects.toMatchObject({ message: 'Alert not found', statusCode: 404 });
    });

    test('requires an authenticated user with a known role', async () => {
      alertModel.getAlertWithAssignment.mockResolvedValue(alert);
      await expect(alertService.updateAlertStatus(1, 'Closed', null))
        .rejects.toMatchObject({ statusCode: 401 });
      await expect(alertService.updateAlertStatus(1, 'Closed', { user_id: 1, role: 'Guest' }))
        .rejects.toMatchObject({ statusCode: 403 });
    });

    test('denies an Analyst who is neither creator nor assigned', async () => {
      alertModel.getAlertWithAssignment.mockResolvedValue(alert);
      await expect(alertService.updateAlertStatus(1, 'Closed', { user_id: 99, role: 'Analyst' }))
        .rejects.toMatchObject({ message: 'Access denied', statusCode: 403 });
      expect(alertModel.updateAlertStatus).not.toHaveBeenCalled();
    });

    test('allows creator Analyst and logs the status change', async () => {
      alertModel.getAlertWithAssignment.mockResolvedValue(alert);
      alertModel.updateAlertStatus.mockResolvedValue({ ...alert, status: 'In Progress' });

      const result = await alertService.updateAlertStatus(1, 'In Progress', { user_id: 3, role: 'Analyst' });

      expect(result.status).toBe('In Progress');
      expect(logModel.insertLog).toHaveBeenCalledWith(expect.objectContaining({
        incident_id: 8,
        user_id: 3,
        action_type: 'UPDATE_ALERT_STATUS',
      }));
    });

    test('allows assigned Analyst', async () => {
      alertModel.getAlertWithAssignment.mockResolvedValue(alert);
      alertModel.updateAlertStatus.mockResolvedValue({ ...alert, status: 'Closed' });

      await expect(
        alertService.updateAlertStatus(1, 'Closed', { user_id: 4, role: 'Analyst' })
      ).resolves.toMatchObject({ status: 'Closed' });
    });

    test('allows Manager and Administrator', async () => {
      alertModel.getAlertWithAssignment.mockResolvedValue(alert);
      alertModel.updateAlertStatus.mockResolvedValue({ ...alert, status: 'Closed' });

      await expect(alertService.updateAlertStatus(1, 'Closed', { user_id: 2, role: 'Manager' }))
        .resolves.toMatchObject({ status: 'Closed' });
      await expect(alertService.updateAlertStatus(1, 'Closed', { user_id: 1, role: 'Administrator' }))
        .resolves.toMatchObject({ status: 'Closed' });
    });
  });
});
