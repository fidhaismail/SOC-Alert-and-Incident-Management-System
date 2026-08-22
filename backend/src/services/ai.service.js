const createServiceError = require('../utils/serviceError');

const VALID_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

/**
 * Validates and sanitizes the structured output returned from the AI model.
 * Enforces strict compliance with the required triage schema.
 */
function validateAiAnalysis(data) {
  if (!data || typeof data !== 'object') {
    throw createServiceError('Invalid AI response: response is not a valid JSON object', 502);
  }

  // 1. Validate riskScore (integer 0 to 100)
  let riskScore = Number(data.riskScore);
  if (isNaN(riskScore)) {
    throw createServiceError('Invalid AI response: riskScore must be a number', 502);
  }
  riskScore = Math.min(100, Math.max(0, Math.round(riskScore)));

  // 2. Validate severity (LOW, MEDIUM, HIGH, CRITICAL)
  let severity = String(data.severity || '').trim().toUpperCase();
  if (!VALID_SEVERITIES.includes(severity)) {
    throw createServiceError(`Invalid AI response: severity '${severity}' must be one of LOW, MEDIUM, HIGH, CRITICAL`, 502);
  }

  // 3. Validate threatType (non-empty string)
  const threatType = String(data.threatType || '').trim();
  if (!threatType) {
    throw createServiceError('Invalid AI response: threatType is required', 502);
  }

  // 4. Validate mitreTechnique (evidence-based)
  const mitreRaw = data.mitreTechnique || {};
  let mitreId = String(mitreRaw.id || '').trim();
  let mitreName = String(mitreRaw.name || '').trim();
  let mitreConfidence = Number(mitreRaw.confidence);

  if (isNaN(mitreConfidence)) {
    mitreConfidence = 0;
  } else if (mitreConfidence > 0 && mitreConfidence <= 1) {
    // If model returns float (e.g. 0.85), normalize to 0-100 percentage
    mitreConfidence = Math.round(mitreConfidence * 100);
  } else {
    mitreConfidence = Math.min(100, Math.max(0, Math.round(mitreConfidence)));
  }

  if (!mitreId || mitreId.toUpperCase() === 'N/A' || !mitreName || mitreName.toLowerCase().includes('insufficient')) {
    mitreId = 'N/A';
    mitreName = 'Insufficient evidence';
    mitreConfidence = 0;
  }

  const mitreTechnique = {
    id: mitreId,
    name: mitreName,
    confidence: mitreConfidence
  };

  // 5. Validate reasoning (non-empty string)
  const reasoning = String(data.reasoning || '').trim();
  if (!reasoning) {
    throw createServiceError('Invalid AI response: reasoning is required', 502);
  }

  // 6. Validate recommendedActions (array of strings)
  let recommendedActions = data.recommendedActions;
  if (!Array.isArray(recommendedActions)) {
    if (typeof recommendedActions === 'string' && recommendedActions.trim()) {
      recommendedActions = [recommendedActions.trim()];
    } else {
      throw createServiceError('Invalid AI response: recommendedActions must be an array', 502);
    }
  }

  recommendedActions = recommendedActions
    .map(action => String(action || '').trim())
    .filter(action => action.length > 0);

  if (recommendedActions.length === 0) {
    throw createServiceError('Invalid AI response: recommendedActions must contain at least one action item', 502);
  }

  return {
    riskScore,
    severity,
    threatType,
    mitreTechnique,
    reasoning,
    recommendedActions
  };
}

/**
 * Builds the system & user prompt for the SOC alert triage analysis.
 */
function buildTriagePrompt(alert) {
  return `You are a Senior Security Operations Center (SOC) Tier-1 Triage Analyst.
Analyze the following security alert and provide a structured technical triage assessment.

Alert Details:
- Alert ID: ${alert.alert_id}
- Description: ${alert.alert_description}
- Current Severity: ${alert.severity_level}
- Current Status: ${alert.status}
- Timestamp: ${alert.alert_timestamp}

CRITICAL INSTRUCTIONS:
1. Return your analysis as a STRICT JSON object with NO markdown formatting, NO backticks, and NO surrounding text.
2. Structure must EXACTLY match:
{
  "riskScore": <integer between 0 and 100 representing overall risk>,
  "severity": <one of "LOW", "MEDIUM", "HIGH", "CRITICAL">,
  "threatType": <concise threat category, e.g. "Brute Force Authentication", "Phishing", "SQL Injection", "Data Exfiltration", "Suspicious Process Execution", "Port Scan", "Benign / False Positive">,
  "mitreTechnique": {
    "id": <MITRE ATT&CK technique ID e.g. "T1110", or "N/A" if insufficient evidence>,
    "name": <MITRE ATT&CK technique name e.g. "Brute Force", or "Insufficient evidence">,
    "confidence": <integer between 0 and 100 indicating mapping confidence>
  },
  "reasoning": <concise 2-3 sentence technical justification of the threat assessment>,
  "recommendedActions": [
    <2-4 specific, actionable next steps for the SOC analyst to investigate or contain the threat>
  ]
}

3. MITRE ATT&CK MAPPING RULE:
   The mapping MUST be strictly evidence-based from the alert description.
   Do NOT invent, extrapolate, or guess a MITRE technique if the description lacks specific indicators.
   If there is insufficient evidence, you MUST return:
   "mitreTechnique": {
     "id": "N/A",
     "name": "Insufficient evidence",
     "confidence": 0
   }

4. The recommendedActions are strictly advisory for human analysts.
`;
}

/**
 * Analyzes a security alert using the configured Gemini LLM API.
 * 
 * @param {Object} alert Alert record from database
 * @returns {Promise<Object>} Validated AI triage analysis
 */
/**
 * Validates and sanitizes the structured output returned for incident intelligence.
 */
function validateIncidentAnalysis(data) {
  if (!data || typeof data !== 'object') {
    throw createServiceError('Invalid AI response: response is not a valid JSON object', 502);
  }

  // 1. Validate summary (non-empty string)
  const summary = String(data.summary || '').trim();
  if (!summary) {
    throw createServiceError('Invalid AI response: summary is required', 502);
  }

  // 2. Validate threatAssessment (non-empty string)
  const threatAssessment = String(data.threatAssessment || '').trim();
  if (!threatAssessment) {
    throw createServiceError('Invalid AI response: threatAssessment is required', 502);
  }

  // 3. Validate keyIndicators (array of strings)
  let keyIndicators = data.keyIndicators;
  if (!Array.isArray(keyIndicators)) {
    if (typeof keyIndicators === 'string' && keyIndicators.trim()) {
      keyIndicators = [keyIndicators.trim()];
    } else {
      keyIndicators = [];
    }
  }
  keyIndicators = keyIndicators
    .map(k => String(k || '').trim())
    .filter(k => k.length > 0);

  if (keyIndicators.length === 0) {
    throw createServiceError('Invalid AI response: keyIndicators must contain at least one indicator', 502);
  }

  // 4. Validate mitreTechniques (array of objects with evidence-based validation)
  let mitreTechniques = data.mitreTechniques;
  if (!Array.isArray(mitreTechniques)) {
    if (mitreTechniques && typeof mitreTechniques === 'object') {
      mitreTechniques = [mitreTechniques];
    } else {
      mitreTechniques = [];
    }
  }

  mitreTechniques = mitreTechniques.map(m => {
    if (!m || typeof m !== 'object') {
      return { id: 'N/A', name: 'Insufficient evidence', confidence: 0 };
    }
    let id = String(m.id || '').trim();
    let name = String(m.name || '').trim();
    let confidence = Number(m.confidence);

    if (isNaN(confidence)) {
      confidence = 0;
    } else if (confidence > 0 && confidence <= 1) {
      confidence = Math.round(confidence * 100);
    } else {
      confidence = Math.min(100, Math.max(0, Math.round(confidence)));
    }

    if (!id || id.toUpperCase() === 'N/A' || !name || name.toLowerCase().includes('insufficient')) {
      id = 'N/A';
      name = 'Insufficient evidence';
      confidence = 0;
    }

    return { id, name, confidence };
  });

  if (mitreTechniques.length === 0) {
    mitreTechniques = [{ id: 'N/A', name: 'Insufficient evidence', confidence: 0 }];
  }

  // 5. Validate investigationSteps (array of strings)
  let investigationSteps = data.investigationSteps;
  if (!Array.isArray(investigationSteps)) {
    if (typeof investigationSteps === 'string' && investigationSteps.trim()) {
      investigationSteps = [investigationSteps.trim()];
    } else {
      investigationSteps = [];
    }
  }
  investigationSteps = investigationSteps
    .map(s => String(s || '').trim())
    .filter(s => s.length > 0);

  if (investigationSteps.length === 0) {
    throw createServiceError('Invalid AI response: investigationSteps must contain at least one step', 502);
  }

  // 6. Validate recommendedResponse (array of strings)
  let recommendedResponse = data.recommendedResponse;
  if (!Array.isArray(recommendedResponse)) {
    if (typeof recommendedResponse === 'string' && recommendedResponse.trim()) {
      recommendedResponse = [recommendedResponse.trim()];
    } else {
      recommendedResponse = [];
    }
  }
  recommendedResponse = recommendedResponse
    .map(r => String(r || '').trim())
    .filter(r => r.length > 0);

  if (recommendedResponse.length === 0) {
    throw createServiceError('Invalid AI response: recommendedResponse must contain at least one recommendation', 502);
  }

  return {
    summary,
    threatAssessment,
    keyIndicators,
    mitreTechniques,
    investigationSteps,
    recommendedResponse
  };
}

/**
 * Builds the comprehensive prompt for Incident Intelligence analysis.
 */
function buildIncidentPrompt({ incident, alerts = [], assets = [], responses = [] }) {
  const alertsText = alerts.length
    ? alerts.map(a => `- Alert #${a.alert_id} [${a.severity_level} / ${a.status}]: ${a.alert_description} (Logged: ${a.alert_timestamp})`).join('\n')
    : 'No linked alerts';

  const assetsText = assets.length
    ? assets.map(ast => `- Asset #${ast.asset_id} (${ast.asset_name}) [Type: ${ast.asset_type}, IP: ${ast.ip_address || 'N/A'}, Criticality: ${ast.criticality}]`).join('\n')
    : 'No linked assets';

  const responsesText = responses.length
    ? responses.map(r => `- Action [${r.action_type}]: ${r.action_description} (Timestamp: ${r.action_timestamp})`).join('\n')
    : 'No response actions documented yet';

  return `You are a Principal Incident Response (IR) Commander and Senior SOC Lead.
Analyze the following security incident, including all associated alerts, impacted assets, and recorded response actions, to provide a comprehensive incident intelligence report.

Incident Context:
- Incident ID: #${incident.incident_id}
- Title: ${incident.title}
- Current Priority: ${incident.priority}
- Current Status: ${incident.incident_status}
- Created: ${incident.timestamp}
- Assigned Analyst: ${incident.assigned_analyst_name || incident.assigned_analyst_id || 'Unassigned'}

Related Security Alerts:
${alertsText}

Impacted / Associated Infrastructure Assets:
${assetsText}

Documented Incident Response Actions:
${responsesText}

CRITICAL INSTRUCTIONS:
1. Return your analysis as a STRICT JSON object with NO markdown formatting, NO backticks, and NO surrounding text.
2. Structure must EXACTLY match:
{
  "summary": <concise executive summary of what occurred in this incident>,
  "threatAssessment": <in-depth threat assessment describing scope, attacker objectives, threat severity, and potential blast radius>,
  "keyIndicators": [
    <array of 2-5 key indicators of compromise (IOCs), suspicious patterns, IPs, tools, or observations>
  ],
  "mitreTechniques": [
    {
      "id": <MITRE ATT&CK technique ID e.g. "T1110", or "N/A" if insufficient evidence>,
      "name": <MITRE ATT&CK technique name e.g. "Brute Force", or "Insufficient evidence">,
      "confidence": <integer between 0 and 100>
    }
  ],
  "investigationSteps": [
    <array of 3-5 prioritized technical investigation steps for the SOC team to perform>
  ],
  "recommendedResponse": [
    <array of 3-5 concrete containment, eradication, and recovery recommendations>
  ]
}

3. MITRE ATT&CK MAPPING RULE:
   MITRE ATT&CK mapping MUST remain evidence-based from the provided alerts, assets, and incident data.
   Do NOT invent or hallucinate techniques just to populate the schema.
   If there is insufficient evidence for specific techniques, you MUST return:
   "mitreTechniques": [
     {
       "id": "N/A",
       "name": "Insufficient evidence",
       "confidence": 0
     }
   ]

4. The recommendedResponse actions are strictly advisory for human incident commanders and must never be auto-executed.
`;
}

/**
 * Helper to call Gemini API with given prompt and generation config.
 */
async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw createServiceError(
      'GEMINI_API_KEY is not configured in the server environment. Please set GEMINI_API_KEY in backend/.env',
      503
    );
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const endpointUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2
    }
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

  let response;
  try {
    response = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw createServiceError('AI service request timed out after 30 seconds', 504);
    }
    throw createServiceError(`Failed to connect to Gemini API: ${err.message}`, 502);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status}`;
    try {
      const errorJson = await response.json();
      if (errorJson.error && errorJson.error.message) {
        errorDetail = errorJson.error.message;
      }
    } catch {}
    throw createServiceError(`Gemini API error (${response.status}): ${errorDetail}`, 502);
  }

  let resultJson;
  try {
    resultJson = await response.json();
  } catch (err) {
    throw createServiceError('Failed to parse Gemini API response', 502);
  }

  const candidate = resultJson.candidates && resultJson.candidates[0];
  const textContent = candidate && candidate.content && candidate.content.parts && candidate.content.parts[0] && candidate.content.parts[0].text;

  if (!textContent) {
    throw createServiceError('Gemini API returned an empty or invalid response', 502);
  }

  let parsed;
  try {
    parsed = JSON.parse(textContent);
  } catch (err) {
    const cleaned = textContent.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw createServiceError('Failed to parse AI output as JSON: ' + textContent.slice(0, 100), 502);
    }
  }

  return parsed;
}

/**
 * Analyzes an alert using the configured Gemini LLM API.
 */
exports.analyzeAlert = async (alert) => {
  const prompt = buildTriagePrompt(alert);
  const parsed = await callGemini(prompt);
  return validateAiAnalysis(parsed);
};

/**
 * Analyzes an incident and its associated context using the configured Gemini LLM API.
 */
exports.analyzeIncident = async (incidentData) => {
  const prompt = buildIncidentPrompt(incidentData);
  const parsed = await callGemini(prompt);
  return validateIncidentAnalysis(parsed);
};

// Export validation and prompt helpers for unit testing
exports.validateAiAnalysis = validateAiAnalysis;
exports.validateIncidentAnalysis = validateIncidentAnalysis;
exports.buildTriagePrompt = buildTriagePrompt;
exports.buildIncidentPrompt = buildIncidentPrompt;

