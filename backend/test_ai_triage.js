const assert = require('assert');
const jwt = require('jsonwebtoken');
const { validateAiAnalysis, buildTriagePrompt } = require('./src/services/ai.service');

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

  // Test 3: Alert not found returns 404 (mocking model or DB)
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

  server.close();

  console.log(`\n========================================`);
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
})();
