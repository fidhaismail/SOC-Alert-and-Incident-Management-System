const aiService = require('../src/services/ai.service');

const validTriage = {
  riskScore: 85,
  severity: 'HIGH',
  threatType: 'Brute Force Authentication',
  mitreTechnique: { id: 'T1110', name: 'Brute Force', confidence: 90 },
  reasoning: 'Repeated failed login attempts.',
  recommendedActions: ['Block source IP', 'Reset account password'],
};

const validIncident = {
  summary: 'Multi-stage intrusion detected.',
  threatAssessment: 'High severity with lateral movement.',
  keyIndicators: ['Failed logins from 10.0.0.5', 'Suspicious PowerShell execution'],
  mitreTechniques: [{ id: 'T1059', name: 'Command and Scripting Interpreter', confidence: 80 }],
  investigationSteps: ['Isolate host', 'Review authentication logs'],
  recommendedResponse: ['Block malicious IP', 'Reset credentials'],
};

function geminiResponse(text) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
  };
}

function expectServiceError(error, statusCode, messagePattern) {
  expect(error.statusCode).toBe(statusCode);
  if (messagePattern) expect(error.message).toMatch(messagePattern);
}

describe('AI service validation', () => {
  test('validates and normalizes a complete triage response', () => {
    const output = aiService.validateAiAnalysis({
      ...validTriage,
      riskScore: 120,
      severity: ' high ',
      mitreTechnique: { id: 'T1110', name: 'Brute Force', confidence: 0.8 },
      recommendedActions: ['  Block IP  ', ''],
    });

    expect(output).toEqual({
      riskScore: 100,
      severity: 'HIGH',
      threatType: 'Brute Force Authentication',
      mitreTechnique: { id: 'T1110', name: 'Brute Force', confidence: 80 },
      reasoning: 'Repeated failed login attempts.',
      recommendedActions: ['Block IP'],
    });
  });

  test('validates triage rejects invalid structures with 502', () => {
    const cases = [
      [null, /not a valid JSON object/],
      [{ ...validTriage, riskScore: 'nope' }, /riskScore must be a number/],
      [{ ...validTriage, severity: 'URGENT' }, /must be one of LOW/],
      [{ ...validTriage, threatType: '' }, /threatType is required/],
      [{ ...validTriage, reasoning: '' }, /reasoning is required/],
      [{ ...validTriage, recommendedActions: [] }, /at least one action item/],
      [{ ...validTriage, recommendedActions: 42 }, /must be an array/],
    ];

    for (const [input, pattern] of cases) {
      let caught;
      try { aiService.validateAiAnalysis(input); } catch (err) { caught = err; }
      expect(caught).toBeDefined();
      expectServiceError(caught, 502, pattern);
    }
  });

  test('normalizes missing MITRE evidence and single action string', () => {
    const output = aiService.validateAiAnalysis({
      ...validTriage,
      riskScore: -5,
      mitreTechnique: { id: 'N/A', name: 'Insufficient evidence', confidence: 50 },
      recommendedActions: 'Monitor firewall logs',
    });

    expect(output.riskScore).toBe(0);
    expect(output.mitreTechnique).toEqual({ id: 'N/A', name: 'Insufficient evidence', confidence: 0 });
    expect(output.recommendedActions).toEqual(['Monitor firewall logs']);
  });

  test('validates incident analysis and applies safe defaults', () => {
    const output = aiService.validateIncidentAnalysis({
      ...validIncident,
      keyIndicators: 'Single indicator',
      mitreTechniques: [],
      investigationSteps: 'One step',
      recommendedResponse: 'One recommendation',
    });

    expect(output.keyIndicators).toEqual(['Single indicator']);
    expect(output.mitreTechniques).toEqual([{ id: 'N/A', name: 'Insufficient evidence', confidence: 0 }]);
    expect(output.investigationSteps).toEqual(['One step']);
    expect(output.recommendedResponse).toEqual(['One recommendation']);
  });

  test('validates incident rejects missing required fields', () => {
    const cases = [
      [{ ...validIncident, summary: '' }, /summary is required/],
      [{ ...validIncident, threatAssessment: '' }, /threatAssessment is required/],
      [{ ...validIncident, keyIndicators: [] }, /keyIndicators must contain/],
      [{ ...validIncident, investigationSteps: [] }, /investigationSteps must contain/],
      [{ ...validIncident, recommendedResponse: [] }, /recommendedResponse must contain/],
    ];

    for (const [input, pattern] of cases) {
      let caught;
      try { aiService.validateIncidentAnalysis(input); } catch (err) { caught = err; }
      expect(caught).toBeDefined();
      expectServiceError(caught, 502, pattern);
    }
  });

  test('builds prompts with alert and incident context', () => {
    const triagePrompt = aiService.buildTriagePrompt({
      alert_id: 42,
      alert_description: 'SSH brute force',
      severity_level: 'High',
      status: 'New',
      alert_timestamp: '2026-01-01T00:00:00.000Z',
    });
    expect(triagePrompt).toContain('Alert ID: 42');
    expect(triagePrompt).toContain('SSH brute force');
    expect(triagePrompt).toContain('MITRE ATT&CK MAPPING RULE');

    const incidentPrompt = aiService.buildIncidentPrompt({
      incident: {
        incident_id: 9,
        title: 'Ransomware',
        priority: 'Critical',
        incident_status: 'In Progress',
        timestamp: '2026-01-01T00:00:00.000Z',
      },
      alerts: [{ alert_id: 2, severity_level: 'Critical', status: 'New', alert_description: 'Encrypted files' }],
      assets: [{ asset_id: 3, asset_name: 'DB-01', asset_type: 'Server', ip_address: '10.0.0.2', criticality: 'Critical' }],
      responses: [{ action_type: 'ISOLATE', action_description: 'Host isolated' }],
    });
    expect(incidentPrompt).toContain('Incident ID: #9');
    expect(incidentPrompt).toContain('Ransomware');
    expect(incidentPrompt).toContain('Encrypted files');
    expect(incidentPrompt).toContain('DB-01');
    expect(incidentPrompt).toContain('Host isolated');
  });
});

describe('AI service Gemini calls and fallback handling', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    process.env.GEMINI_MODEL = 'test-gemini-model';
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('returns validated triage analysis from a successful Gemini response', async () => {
    global.fetch.mockResolvedValue(geminiResponse(JSON.stringify(validTriage)));

    const result = await aiService.analyzeAlert({ alert_id: 1, alert_description: 'Brute force' });

    expect(result).toEqual(aiService.validateAiAnalysis(validTriage));
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('test-gemini-model'),
      expect.objectContaining({ method: 'POST' })
    );
    const callBody = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(callBody.contents[0].parts[0].text).toContain('Brute force');
  });

  test('parses fence-wrapped JSON fallback', async () => {
    global.fetch.mockResolvedValue(geminiResponse('```json\n' + JSON.stringify(validTriage) + '\n```'));

    await expect(aiService.analyzeAlert({ alert_id: 1, alert_description: 'x' }))
      .resolves.toMatchObject({ severity: 'HIGH', riskScore: 85 });
  });

  test('returns validated incident analysis from Gemini', async () => {
    global.fetch.mockResolvedValue(geminiResponse(JSON.stringify(validIncident)));

    const result = await aiService.analyzeIncident({
      incident: { incident_id: 1, title: 'Test incident', priority: 'High', incident_status: 'Open', timestamp: 'now' },
    });

    expect(result.summary).toBe('Multi-stage intrusion detected.');
    expect(result.mitreTechniques).toHaveLength(1);
  });

  test('fails with 503 when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    let caught;
    try { await aiService.analyzeAlert({ alert_id: 1, alert_description: 'x' }); } catch (err) { caught = err; }
    expectServiceError(caught, 503, /GEMINI_API_KEY is not configured/);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('fails with 502 for non-OK Gemini HTTP responses', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: { message: 'quota exhausted' } }),
    });

    let caught;
    try { await aiService.analyzeAlert({ alert_id: 1, alert_description: 'x' }); } catch (err) { caught = err; }
    expectServiceError(caught, 502, /Gemini API error \(429\): quota exhausted/);
  });

  test('fails with 502 for network failures', async () => {
    global.fetch.mockRejectedValue(new Error('connect ECONNREFUSED'));

    let caught;
    try { await aiService.analyzeAlert({ alert_id: 1, alert_description: 'x' }); } catch (err) { caught = err; }
    expectServiceError(caught, 502, /Failed to connect to Gemini API/);
  });

  test('maps an AbortError to a 504 timeout error', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    global.fetch.mockRejectedValue(abortError);

    let caught;
    try { await aiService.analyzeAlert({ alert_id: 1, alert_description: 'x' }); } catch (err) { caught = err; }
    expectServiceError(caught, 504, /timed out after 30 seconds/);
  });

  test('fails with 502 for unparseable Gemini envelope and empty candidates', async () => {
    global.fetch.mockResolvedValueOnce({ ok: true, status: 200, json: async () => { throw new Error('bad'); } });
    let caught;
    try { await aiService.analyzeAlert({ alert_id: 1, alert_description: 'x' }); } catch (err) { caught = err; }
    expectServiceError(caught, 502, /Failed to parse Gemini API response/);

    global.fetch.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ candidates: [] }) });
    caught = null;
    try { await aiService.analyzeAlert({ alert_id: 1, alert_description: 'x' }); } catch (err) { caught = err; }
    expectServiceError(caught, 502, /empty or invalid response/);
  });

  test('fails with 502 for non-JSON AI output', async () => {
    global.fetch.mockResolvedValue(geminiResponse('not json at all'));

    let caught;
    try { await aiService.analyzeAlert({ alert_id: 1, alert_description: 'x' }); } catch (err) { caught = err; }
    expectServiceError(caught, 502, /Failed to parse AI output as JSON/);
  });

  test('propagates schema validation errors from Gemini output', async () => {
    global.fetch.mockResolvedValue(geminiResponse(JSON.stringify({ ...validTriage, severity: 'INVALID' })));

    let caught;
    try { await aiService.analyzeAlert({ alert_id: 1, alert_description: 'x' }); } catch (err) { caught = err; }
    expectServiceError(caught, 502, /severity 'INVALID'/);
  });
});
