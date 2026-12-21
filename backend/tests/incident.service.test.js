jest.mock('../src/models/alert.model');
jest.mock('../src/models/incident.model');
jest.mock('../src/models/log.model');

const alertModel = require('../src/models/alert.model');
const incidentModel = require('../src/models/incident.model');
const logModel = require('../src/models/log.model');
const incidentService = require('../src/services/incident.service');

describe('incident service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('convertAlertToIncident throws when alert is missing', async () => {
    alertModel.getAlertById.mockResolvedValue(null);
    await expect(incidentService.convertAlertToIncident(1)).rejects.toThrow('Alert not found');
  });

  test('convertAlertToIncident creates an Open incident, links the alert, and logs it', async () => {
    alertModel.getAlertById.mockResolvedValue({
      alert_id: 5,
      alert_description: 'SQL injection attempt',
      severity_level: 'High',
      created_by: 3,
    });
    incidentModel.insertIncident.mockResolvedValue({ incident_id: 12, incident_status: 'Open' });

    const result = await incidentService.convertAlertToIncident(5);

    expect(result).toEqual({ incident_id: 12, incident_status: 'Open' });
    expect(incidentModel.insertIncident).toHaveBeenCalledWith(expect.objectContaining({
      title: 'SQL injection attempt',
      incident_status: 'Open',
      priority: 'High',
    }));
    expect(alertModel.assignIncidentToAlert).toHaveBeenCalledWith(5, 12);
    expect(logModel.insertLog).toHaveBeenCalledWith(expect.objectContaining({
      incident_id: 12,
      user_id: 3,
      action_type: 'CREATE_INCIDENT',
    }));
  });

  test('getIncidentById and listIncidents delegate to the model', async () => {
    incidentModel.getIncidentById.mockResolvedValueOnce({ incident_id: 1 });
    await expect(incidentService.getIncidentById(1)).resolves.toEqual({ incident_id: 1 });
    incidentModel.getIncidentById.mockResolvedValueOnce(null);
    await expect(incidentService.getIncidentById(2)).rejects.toThrow('Incident not found');

    incidentModel.listIncidents.mockResolvedValue([{ incident_id: 1 }]);
    await expect(incidentService.listIncidents()).resolves.toEqual([{ incident_id: 1 }]);
  });

  test('assignAnalystToIncident throws for missing incident and logs a successful assignment', async () => {
    incidentModel.getIncidentById.mockResolvedValueOnce(null);
    await expect(incidentService.assignAnalystToIncident(1, 3, 2)).rejects.toThrow('Incident not found');

    incidentModel.getIncidentById.mockResolvedValueOnce({ incident_id: 1 });
    incidentModel.assignAnalystToIncident.mockResolvedValue(undefined);
    await incidentService.assignAnalystToIncident(1, 3, 2);
    expect(incidentModel.assignAnalystToIncident).toHaveBeenCalledWith(1, 3);
    expect(logModel.insertLog).toHaveBeenCalledWith(expect.objectContaining({
      incident_id: 1,
      user_id: 2,
      action_type: 'ASSIGN_ANALYST',
    }));
  });

  describe('updateIncidentStatus', () => {
    const incident = { incident_id: 4, incident_status: 'Open', assigned_analyst_id: 3 };

    test('validates status and existence', async () => {
      await expect(incidentService.updateIncidentStatus(4, '', { user_id: 3, role: 'Analyst' }))
        .rejects.toMatchObject({ message: 'Status is required', statusCode: 400 });
      await expect(incidentService.updateIncidentStatus(4, 'Unknown', { user_id: 3, role: 'Analyst' }))
        .rejects.toMatchObject({ message: 'Invalid incident status', statusCode: 400 });

      incidentModel.getIncidentById.mockResolvedValue(null);
      await expect(incidentService.updateIncidentStatus(4, 'Closed', { user_id: 3, role: 'Analyst' }))
        .rejects.toMatchObject({ message: 'Incident not found', statusCode: 404 });
    });

    test('requires authenticated user with known role', async () => {
      incidentModel.getIncidentById.mockResolvedValue(incident);
      await expect(incidentService.updateIncidentStatus(4, 'Closed', null))
        .rejects.toMatchObject({ statusCode: 401 });
      await expect(incidentService.updateIncidentStatus(4, 'Closed', { user_id: 1, role: 'Guest' }))
        .rejects.toMatchObject({ statusCode: 403 });
    });

    test('denies Analyst who is not assigned, allows assigned Analyst', async () => {
      incidentModel.getIncidentById.mockResolvedValue(incident);
      await expect(incidentService.updateIncidentStatus(4, 'Closed', { user_id: 99, role: 'Analyst' }))
        .rejects.toMatchObject({ message: 'Access denied', statusCode: 403 });
      expect(incidentModel.updateIncidentStatus).not.toHaveBeenCalled();

      incidentModel.updateIncidentStatus.mockResolvedValue({ ...incident, incident_status: 'In Progress' });
      const result = await incidentService.updateIncidentStatus(4, 'In Progress', { user_id: 3, role: 'Analyst' });
      expect(result.incident_status).toBe('In Progress');
      expect(logModel.insertLog).toHaveBeenCalledWith(expect.objectContaining({
        incident_id: 4,
        user_id: 3,
        action_type: 'UPDATE_INCIDENT_STATUS',
      }));
    });

    test('allows Manager and Administrator to update status', async () => {
      incidentModel.getIncidentById.mockResolvedValue(incident);
      incidentModel.updateIncidentStatus.mockResolvedValue({ ...incident, incident_status: 'Closed' });

      await expect(incidentService.updateIncidentStatus(4, 'Closed', { user_id: 2, role: 'Manager' }))
        .resolves.toMatchObject({ incident_status: 'Closed' });
      await expect(incidentService.updateIncidentStatus(4, 'Closed', { user_id: 1, role: 'Administrator' }))
        .resolves.toMatchObject({ incident_status: 'Closed' });
    });
  });
});
