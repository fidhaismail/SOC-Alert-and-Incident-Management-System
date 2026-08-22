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
exports.analyzeAlert = async (alert) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw createServiceError(
      'GEMINI_API_KEY is not configured in the server environment. Please set GEMINI_API_KEY in backend/.env',
      503
    );
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const prompt = buildTriagePrompt(alert);

  const endpointUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: prompt
          }
        ]
      }
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2
    }
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

  let response;
  try {
    response = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw createServiceError('AI service request timed out after 15 seconds', 504);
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

  let parsedAnalysis;
  try {
    parsedAnalysis = JSON.parse(textContent);
  } catch (err) {
    // Attempt fallback in case response was wrapped in markdown ```json ... ```
    const cleaned = textContent.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    try {
      parsedAnalysis = JSON.parse(cleaned);
    } catch {
      throw createServiceError('Failed to parse AI output as JSON: ' + textContent.slice(0, 100), 502);
    }
  }

  return validateAiAnalysis(parsedAnalysis);
};

// Export validation helper for unit testing
exports.validateAiAnalysis = validateAiAnalysis;
exports.buildTriagePrompt = buildTriagePrompt;
