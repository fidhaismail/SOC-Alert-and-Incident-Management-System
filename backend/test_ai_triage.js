const assert = require('assert');
const jwt = require('jsonwebtoken');
const { validateAiAnalysis, validateIncidentAnalysis, buildTriagePrompt, buildIncidentPrompt } = require('./src/services/ai.service');

console.log('=== Running AI Alert Triage Unit & Integration Tests ===\n');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`✗ ${name}`);
    console.error(`  Error: ${err.message}`);
    failed++;
  }
}

async function testAsync(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`✗ ${name}`);
    console.error(`  Error: ${err.message}`);
    failed++;
  }
}

// 1. Validation Tests
test('validateAiAnalysis accepts fully valid triage object', () => {
  const input = {
    riskScore: 85,
    severity: 'HIGH',
    threatType: 'Brute Force Authentication',
    mitreTechnique: {
      id: 'T1110',
      name: 'Brute Force',
      confidence: 90
    },
    reasoning: 'Repeated failed login attempts over short time window.',
    recommendedActions: [
      'Block source IP at firewall',
      'Force password reset for targeted account'
    ]
  };

  const output = validateAiAnalysis(input);
  assert.strictEqual(output.riskScore, 85);
  assert.strictEqual(output.severity, 'HIGH');
  assert.strictEqual(output.threatType, 'Brute Force Authentication');
  assert.strictEqual(output.mitreTechnique.id, 'T1110');
  assert.strictEqual(output.mitreTechnique.confidence, 90);
  assert.strictEqual(output.recommendedActions.length, 2);
});

test('validateAiAnalysis normalizes riskScore bounds', () => {
  const inputLow = {
    riskScore: -10,
    severity: 'LOW',
    threatType: 'Port Scan',
    mitreTechnique: { id: 'T1046', name: 'Network Service Discovery', confidence: 60 },
    reasoning: 'Routine external port scan detected.',
    recommendedActions: ['Monitor firewall logs']
  };
  assert.strictEqual(validateAiAnalysis(inputLow).riskScore, 0);

  const inputHigh = { ...inputLow, riskScore: 150 };
  assert.strictEqual(validateAiAnalysis(inputHigh).riskScore, 100);
});

test('validateAiAnalysis handles evidence-based MITRE default (N/A / Insufficient evidence)', () => {
  const input = {
    riskScore: 20,
    severity: 'LOW',
    threatType: 'Generic Anomaly',
    mitreTechnique: {
      id: 'N/A',
      name: 'Insufficient evidence',
      confidence: 0
    },
    reasoning: 'Alert contains no specific indicators or signatures.',
    recommendedActions: ['Perform deeper packet inspection']
  };

  const output = validateAiAnalysis(input);
  assert.strictEqual(output.mitreTechnique.id, 'N/A');
  assert.strictEqual(output.mitreTechnique.name, 'Insufficient evidence');
  assert.strictEqual(output.mitreTechnique.confidence, 0);
});

test('validateAiAnalysis rejects invalid severity', () => {
  const input = {
    riskScore: 50,
    severity: 'URGENT', // Invalid enum
    threatType: 'Phishing',
    mitreTechnique: { id: 'N/A', name: 'Insufficient evidence', confidence: 0 },
    reasoning: 'Suspected malicious link.',
    recommendedActions: ['Isolate user inbox']
  };

  assert.throws(() => validateAiAnalysis(input), /must be one of LOW, MEDIUM, HIGH, CRITICAL/);
});

test('validateAiAnalysis rejects missing threatType or reasoning', () => {
  const inputNoThreat = {
    riskScore: 50,
    severity: 'MEDIUM',
    threatType: '',
    mitreTechnique: { id: 'N/A', name: 'Insufficient evidence', confidence: 0 },
    reasoning: 'Valid reasoning.',
    recommendedActions: ['Action 1']
  };
  assert.throws(() => validateAiAnalysis(inputNoThreat), /threatType is required/);

  const inputNoReasoning = {
    ...inputNoThreat,
    threatType: 'Valid threat',
    reasoning: ''
  };
  assert.throws(() => validateAiAnalysis(inputNoReasoning), /reasoning is required/);
});

test('validateAiAnalysis rejects empty recommendedActions', () => {
  const input = {
    riskScore: 50,
    severity: 'MEDIUM',
    threatType: 'Valid threat',
    mitreTechnique: { id: 'N/A', name: 'Insufficient evidence', confidence: 0 },
    reasoning: 'Valid reasoning',
    recommendedActions: []
  };
  assert.throws(() => validateAiAnalysis(input), /must contain at least one action item/);
});

test('validateAiAnalysis converts single string recommendedAction to array', () => {
  const input = {
    riskScore: 60,
    severity: 'MEDIUM',
    threatType: 'Suspicious Reconnaissance',
    mitreTechnique: { id: 'T1595', name: 'Active Scanning', confidence: 0.8 },
    reasoning: 'Reconnaissance activity observed.',
    recommendedActions: 'Block source range'
  };

  const output = validateAiAnalysis(input);
  assert.deepStrictEqual(output.recommendedActions, ['Block source range']);
  assert.strictEqual(output.mitreTechnique.confidence, 80); // Converted 0.8 to 80%
});

test('buildTriagePrompt includes alert details and strict schema guidelines', () => {
  const prompt = buildTriagePrompt({
    alert_id: 42,
    alert_description: 'Multiple failed SSH logins from 192.168.1.100',
    severity_level: 'High',
    status: 'New',
    alert_timestamp: new Date().toISOString()
  });

  assert(prompt.includes('Alert ID: 42'));
  assert(prompt.includes('Multiple failed SSH logins'));
  assert(prompt.includes('STRICT JSON'));
  assert(prompt.includes('MITRE ATT&CK MAPPING RULE'));
});
// Incident Intelligence Validation Tests
test('validateIncidentAnalysis accepts fully valid incident intelligence object', () => {
  const input = {
    summary: 'Multi-stage ransomware intrusion detected affecting core database and domain controller.',
    threatAssessment: 'High-severity adversary activity with active lateral movement and data staging.',
    keyIndicators: [
      'Failed logins from 192.168.1.50',
      'Suspicious mimikatz execution on WORKSTATION-04',
      'C2 connection to external IP 203.0.113.88'
    ],
    mitreTechniques: [
      { id: 'T1003', name: 'OS Credential Dumping', confidence: 95 },
      { id: 'T1071', name: 'Application Layer Protocol', confidence: 85 }
    ],
    investigationSteps: [
      'Isolate WORKSTATION-04 immediately',
      'Check firewall logs for outbound connections to 203.0.113.88',
      'Review Active Directory logs for compromised account activity'
    ],
    recommendedResponse: [
      'Quarantine affected hosts from the internal network',
      'Revoke Kerberos TGT and reset credentials for affected users',
      'Deploy endpoint containment agent'
    ]
  };

  const output = validateIncidentAnalysis(input);
  assert.strictEqual(output.summary.startsWith('Multi-stage'), true);
  assert.strictEqual(output.threatAssessment.startsWith('High-severity'), true);
  assert.strictEqual(output.keyIndicators.length, 3);
  assert.strictEqual(output.mitreTechniques.length, 2);
  assert.strictEqual(output.mitreTechniques[0].id, 'T1003');
  assert.strictEqual(output.investigationSteps.length, 3);
  assert.strictEqual(output.recommendedResponse.length, 3);
});

test('validateIncidentAnalysis handles evidence-based MITRE default (N/A / Insufficient evidence)', () => {
  const input = {
    summary: 'Generic operational alert escalation.',
    threatAssessment: 'Unclear threat scope due to limited log data.',
    keyIndicators: ['High CPU on server'],
    mitreTechniques: [],
    investigationSteps: ['Collect memory dump'],
    recommendedResponse: ['Continue monitoring']
  };

  const output = validateIncidentAnalysis(input);
  assert.strictEqual(output.mitreTechniques.length, 1);
  assert.strictEqual(output.mitreTechniques[0].id, 'N/A');
  assert.strictEqual(output.mitreTechniques[0].name, 'Insufficient evidence');
  assert.strictEqual(output.mitreTechniques[0].confidence, 0);
});

test('validateIncidentAnalysis rejects missing summary or threatAssessment', () => {
  assert.throws(() => validateIncidentAnalysis({
    summary: '',
    threatAssessment: 'Valid threat',
    keyIndicators: ['k1'],
    mitreTechniques: [{ id: 'N/A', name: 'Insufficient evidence', confidence: 0 }],
    investigationSteps: ['s1'],
    recommendedResponse: ['r1']
  }), /summary is required/);

  assert.throws(() => validateIncidentAnalysis({
    summary: 'Valid summary',
    threatAssessment: '',
    keyIndicators: ['k1'],
    mitreTechniques: [{ id: 'N/A', name: 'Insufficient evidence', confidence: 0 }],
    investigationSteps: ['s1'],
    recommendedResponse: ['r1']
  }), /threatAssessment is required/);
});

test('buildIncidentPrompt aggregates incident, alerts, assets, and responses', () => {
  const prompt = buildIncidentPrompt({
    incident: {
      incident_id: 10,
      title: 'Active Ransomware Outbreak',
      priority: 'Critical',
      incident_status: 'In Progress',
      timestamp: new Date().toISOString(),
      assigned_analyst_name: 'Jane Doe'
    },
    alerts: [
      { alert_id: 1, severity_level: 'Critical', status: 'In Progress', alert_description: 'Mimikatz detected on host A', alert_timestamp: '2026-08-22' }
    ],
    assets: [
      { asset_id: 5, asset_name: 'DB-SRV-01', asset_type: 'Database', ip_address: '10.0.0.5', criticality: 'Critical' }
    ],
    responses: [
      { action_type: 'ISOLATE', action_description: 'Host isolated from VLAN', action_timestamp: '2026-08-22' }
    ]
  });

  assert(prompt.includes('Incident ID: #10'));
  assert(prompt.includes('Active Ransomware Outbreak'));
  assert(prompt.includes('Mimikatz detected on host A'));
  assert(prompt.includes('DB-SRV-01'));
  assert(prompt.includes('Host isolated from VLAN'));
  assert(prompt.includes('MITRE ATT&CK MAPPING RULE'));
});

// 2. HTTP Server and Endpoint Testing
(async () => {
  const app = require('./src/app');
  const http = require('http');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const jwtSecret = process.env.JWT_SECRET || 'secret_key';
  process.env.JWT_SECRET = jwtSecret;

  const validToken = jwt.sign(
    { user_id: 1, user_name: 'test_analyst', role: 'Analyst' },
    jwtSecret,
    { expiresIn: '1h' }
  );

  // Test 1: Unauthenticated request should return 401
  await testAsync('POST /api/ai/alerts/1/analyze returns 401 if unauthenticated', async () => {
    const res = await fetch(`${baseUrl}/api/ai/alerts/1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    assert.strictEqual(res.status, 401);
    const body = await res.json();
    assert.strictEqual(body.message, 'No token provided');
  });

  // Test 2: Invalid alert ID format returns 400
  await testAsync('POST /api/ai/alerts/abc/analyze returns 400 for invalid ID', async () => {
    const res = await fetch(`${baseUrl}/api/ai/alerts/abc/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: validToken
      }
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.strictEqual(body.message, 'Invalid alert ID');
  });

  // Test 3: Alert not found returns 404
  await testAsync('POST /api/ai/alerts/99999/analyze returns 404 when alert does not exist', async () => {
    const alertModel = require('./src/models/alert.model');
    const originalGetAlert = alertModel.getAlertById;
    alertModel.getAlertById = async () => null;

    try {
      const res = await fetch(`${baseUrl}/api/ai/alerts/99999/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: validToken
        }
      });
      assert.strictEqual(res.status, 404);
      const body = await res.json();
      assert.strictEqual(body.message, 'Alert not found');
    } finally {
      alertModel.getAlertById = originalGetAlert;
    }
  });

  // Test 4: Successful analysis flow with mock Gemini AI service
  await testAsync('POST /api/ai/alerts/1/analyze returns 200 with validated triage schema', async () => {
    const alertModel = require('./src/models/alert.model');
    const aiService = require('./src/services/ai.service');
    const originalGetAlert = alertModel.getAlertById;
    const originalAnalyze = aiService.analyzeAlert;

    alertModel.getAlertById = async (id) => ({
      alert_id: id,
      alert_description: 'Suspicious PowerShell encoded command executed',
      severity_level: 'High',
      status: 'New',
      alert_timestamp: new Date()
    });

    aiService.analyzeAlert = async () => ({
      riskScore: 88,
      severity: 'HIGH',
      threatType: 'Suspicious Command Execution',
      mitreTechnique: {
        id: 'T1059.001',
        name: 'Command and Scripting Interpreter: PowerShell',
        confidence: 95
      },
      reasoning: 'Base64 obfuscated PowerShell execution is a common evasion technique.',
      recommendedActions: [
        'Inspect the decoded PowerShell payload',
        'Check endpoint process tree for spawned child processes'
      ]
    });

    try {
      const res = await fetch(`${baseUrl}/api/ai/alerts/1/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: validToken
        }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json();
      assert.strictEqual(json.message, 'Alert analyzed successfully');
      assert.strictEqual(json.data.riskScore, 88);
      assert.strictEqual(json.data.severity, 'HIGH');
      assert.strictEqual(json.data.threatType, 'Suspicious Command Execution');
      assert.strictEqual(json.data.mitreTechnique.id, 'T1059.001');
      assert.strictEqual(json.data.recommendedActions.length, 2);
    } finally {
      alertModel.getAlertById = originalGetAlert;
      aiService.analyzeAlert = originalAnalyze;
    }
  });

  // Test 5: Graceful error when Gemini API returns 502 / invalid output
  await testAsync('POST /api/ai/alerts/1/analyze handles upstream AI service errors gracefully', async () => {
    const alertModel = require('./src/models/alert.model');
    const aiService = require('./src/services/ai.service');
    const createServiceError = require('./src/utils/serviceError');
    const originalGetAlert = alertModel.getAlertById;
    const originalAnalyze = aiService.analyzeAlert;

    alertModel.getAlertById = async (id) => ({
      alert_id: id,
      alert_description: 'Test alert',
      severity_level: 'Low',
      status: 'New'
    });

    aiService.analyzeAlert = async () => {
      throw createServiceError('Gemini API rate limit exceeded', 502);
    };

    try {
      const res = await fetch(`${baseUrl}/api/ai/alerts/1/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: validToken
        }
      });
      assert.strictEqual(res.status, 502);
      const json = await res.json();
      assert.strictEqual(json.message, 'Gemini API rate limit exceeded');
    } finally {
      alertModel.getAlertById = originalGetAlert;
      aiService.analyzeAlert = originalAnalyze;
    }
  });

  // Test 6: POST /api/ai/incidents/:id/analyze unauthenticated
  await testAsync('POST /api/ai/incidents/1/analyze returns 401 if unauthenticated', async () => {
    const res = await fetch(`${baseUrl}/api/ai/incidents/1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    assert.strictEqual(res.status, 401);
  });

  // Test 7: POST /api/ai/incidents/:id/analyze returns 404 if incident not found
  await testAsync('POST /api/ai/incidents/99999/analyze returns 404 when incident does not exist', async () => {
    const incidentModel = require('./src/models/incident.model');
    const originalGetInc = incidentModel.getIncidentById;
    incidentModel.getIncidentById = async () => null;

    try {
      const res = await fetch(`${baseUrl}/api/ai/incidents/99999/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: validToken
        }
      });
      assert.strictEqual(res.status, 404);
      const body = await res.json();
      assert.strictEqual(body.message, 'Incident not found');
    } finally {
      incidentModel.getIncidentById = originalGetInc;
    }
  });

  // Test 8: POST /api/ai/incidents/:id/analyze returns 200 with complete incident intelligence schema
  await testAsync('POST /api/ai/incidents/1/analyze returns 200 with validated incident intelligence schema', async () => {
    const incidentModel = require('./src/models/incident.model');
    const alertModel = require('./src/models/alert.model');
    const assetModel = require('./src/models/asset.model');
    const responseModel = require('./src/models/response.model');
    const aiService = require('./src/services/ai.service');

    const originalGetInc = incidentModel.getIncidentById;
    const originalGetAlerts = alertModel.getAlertsByIncidentId;
    const originalGetAssets = assetModel.getAssetsByIncident;
    const originalGetResp = responseModel.getResponsesByIncident;
    const originalAnalyzeInc = aiService.analyzeIncident;

    incidentModel.getIncidentById = async (id) => ({
      incident_id: id,
      title: 'Suspected Lateral Movement in Finance Subnet',
      priority: 'High',
      incident_status: 'In Progress',
      timestamp: new Date(),
      assigned_analyst_name: 'John Analyst'
    });
    alertModel.getAlertsByIncidentId = async () => [
      { alert_id: 10, alert_description: 'Pass-the-Hash detected on Host B', severity_level: 'High', status: 'In Progress', alert_timestamp: new Date() }
    ];
    assetModel.getAssetsByIncident = async () => [
      { asset_id: 2, asset_name: 'FIN-WS-02', asset_type: 'Workstation', ip_address: '10.2.1.15', criticality: 'High' }
    ];
    responseModel.getResponsesByIncident = async () => [
      { action_id: 1, action_type: 'NETWORK_ISOLATION', action_description: 'Host isolated from LAN', action_timestamp: new Date() }
    ];

    aiService.analyzeIncident = async () => ({
      summary: 'Adversary leveraged Pass-the-Hash technique to move laterally to FIN-WS-02.',
      threatAssessment: 'High-risk targeted compromise targeting financial workstations.',
      keyIndicators: [
        'Pass-the-Hash authentication anomaly',
        'Source workstation FIN-WS-02 (10.2.1.15)'
      ],
      mitreTechniques: [
        { id: 'T1550.002', name: 'Use Alternate Authentication Material: Pass the Hash', confidence: 95 }
      ],
      investigationSteps: [
        'Review NTLM authentication events in domain controller security logs',
        'Check memory on FIN-WS-02 for cached credential hashes'
      ],
      recommendedResponse: [
        'Enforce Remote Credential Guard on all workstations',
        'Rotate NTLM hashes for all local administrator accounts'
      ]
    });

    try {
      const res = await fetch(`${baseUrl}/api/ai/incidents/1/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: validToken
        }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json();
      assert.strictEqual(json.message, 'Incident analyzed successfully');
      assert.strictEqual(typeof json.data.summary, 'string');
      assert.strictEqual(typeof json.data.threatAssessment, 'string');
      assert.strictEqual(Array.isArray(json.data.keyIndicators), true);
      assert.strictEqual(json.data.mitreTechniques[0].id, 'T1550.002');
      assert.strictEqual(Array.isArray(json.data.investigationSteps), true);
      assert.strictEqual(Array.isArray(json.data.recommendedResponse), true);
    } finally {
      incidentModel.getIncidentById = originalGetInc;
      alertModel.getAlertsByIncidentId = originalGetAlerts;
      assetModel.getAssetsByIncident = originalGetAssets;
      responseModel.getResponsesByIncident = originalGetResp;
      aiService.analyzeIncident = originalAnalyzeInc;
    }
  });

  server.close();

  console.log(`\n========================================`);
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
})();
