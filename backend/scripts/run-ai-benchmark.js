#!/usr/bin/env node
/**
 * Runs the AI alert triage benchmark against the live Gemini API.
 *
 * Usage:
 *   node scripts/run-ai-benchmark.js
 *
 * Outputs:
 *   docs/ai-benchmark-results.md
 */

const fs = require('fs');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const aiService = require('../src/services/ai.service');

const FIXTURE_PATH = path.join(__dirname, '..', 'tests', 'fixtures', 'ai_benchmark_alerts.json');
const RESULTS_PATH = path.join(__dirname, '..', '..', 'docs', 'ai-benchmark-results.md');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function matchesExpected(returnedId, expectedIds) {
  return expectedIds.some((expected) => {
    if (expected === 'N/A') return false;
    return returnedId === expected || returnedId.startsWith(`${expected}.`);
  });
}

const MAX_ATTEMPTS = 5;

async function analyzeWithRetry(alert) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const analysis = await aiService.analyzeAlert(alert);
      return { ok: true, analysis, attempts: attempt };
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS) {
        const delayMs = 2000 * attempt;
        console.log(`  transient error on alert ${alert.alert_id}: ${err.message}; retrying in ${delayMs / 1000}s`);
        await sleep(delayMs);
      }
    }
  }
  return {
    ok: false,
    attempts: MAX_ATTEMPTS,
    error: {
      message: lastError.message,
      statusCode: lastError.statusCode || null,
    },
  };
}

function buildMarkdown({ model, runDate, rows, summary }) {
  const lines = [];
  lines.push('# AI Triage Benchmark Results');
  lines.push('');
  lines.push(`- Model: \`${model}\``);
  lines.push(`- Run date: ${runDate}`);
  lines.push(`- Fixture: \`backend/tests/fixtures/ai_benchmark_alerts.json\``);
  lines.push(`- Total alerts: ${summary.total}`);
  lines.push('- Transient API failures retried up to 4 times with linear backoff');
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push('| Metric | Result |');
  lines.push('|---|---|');
  lines.push(`| Valid schema-validated risk scores | ${summary.validScoreCount}/${summary.total} (${summary.validScoreRate}%) |`);
  lines.push(`| Concrete MITRE ATT&CK mappings | ${summary.mappedCount}/${summary.total} (${summary.mappedRate}%) |`);
  lines.push(`| Mapping accuracy (returned ID matches expected) | ${summary.mappingCorrectCount}/${summary.mappedCount} (${summary.mappingAccuracyRate}%) |`);
  lines.push(`| Correct N/A fallback on insufficient evidence | ${summary.fallbackCorrectCount}/${summary.expectedNotApplicableCount} (${summary.fallbackCorrectRate}%) |`);
  lines.push(`| Unexpected N/A on alerts with concrete evidence | ${summary.unexpectedNaCount} |`);
  lines.push('');
  lines.push('## Per-alert results');
  lines.push('');
  lines.push('| # | Category | Expected MITRE | Returned MITRE | Confidence | Risk | Severity | Validation |');
  lines.push('|---|---|---|---|---|---|---|---|');
  for (const row of rows) {
    const expected = row.expectedMitreIds.join(', ');
    if (row.ok) {
      const technique = row.analysis.mitreTechnique;
      lines.push(
        `| ${row.alert_id} | ${row.category} | ${expected} | ${technique.id} (${technique.name}) | ${technique.confidence}% | ${row.analysis.riskScore}/100 | ${row.analysis.severity} | Valid |`
      );
    } else {
      const errorText = (row.error?.message || 'unknown error').replace(/\|/g, '\\|').replace(/\n/g, ' ');
      lines.push(
        `| ${row.alert_id} | ${row.category} | ${expected} | — | — | — | — | Error (${row.error?.statusCode || 'n/a'}): ${errorText} |`
      );
    }
  }
  lines.push('');
  lines.push('## Reproduce');
  lines.push('');
  lines.push('```bash');
  lines.push('cd backend');
  lines.push('node scripts/run-ai-benchmark.js');
  lines.push('```');
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const alerts = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8'));
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const runDate = new Date().toISOString();

  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not set in backend/.env');
  }

  const rows = [];
  for (const alert of alerts) {
    const result = await analyzeWithRetry(alert);
    if (result.ok) {
      rows.push({ ...alert, ...result });
      const technique = result.analysis.mitreTechnique;
      console.log(
        `[${alert.alert_id}/${alerts.length}] ${alert.category}: risk=${result.analysis.riskScore}, ` +
          `MITRE=${technique.id}, confidence=${technique.confidence}%`
      );
    } else {
      rows.push({ ...alert, ...result });
      console.log(
        `[${alert.alert_id}/${alerts.length}] ${alert.category}: ERROR ${result.error.statusCode || ''} ${result.error.message}`
      );
    }
    await sleep(500);
  }

  const total = rows.length;
  const validRows = rows.filter((row) => row.ok);
  const mappedRows = validRows.filter((row) => row.analysis.mitreTechnique.id !== 'N/A');
  const expectedNotApplicable = rows.filter((row) => row.expectedMitreIds.length === 1 && row.expectedMitreIds[0] === 'N/A');
  const expectedConcrete = rows.filter((row) => !(row.expectedMitreIds.length === 1 && row.expectedMitreIds[0] === 'N/A'));

  const mappingCorrectCount = mappedRows.filter((row) =>
    matchesExpected(row.analysis.mitreTechnique.id, row.expectedMitreIds)
  ).length;
  const fallbackCorrectCount = expectedNotApplicable.filter(
    (row) => row.ok && row.analysis.mitreTechnique.id === 'N/A'
  ).length;
  const unexpectedNaCount = expectedConcrete.filter(
    (row) => row.ok && row.analysis.mitreTechnique.id === 'N/A'
  ).length;

  const pct = (numerator, denominator) =>
    denominator === 0 ? 0 : Math.round((numerator / denominator) * 1000) / 10;

  const summary = {
    total,
    validScoreCount: validRows.length,
    validScoreRate: pct(validRows.length, total),
    mappedCount: mappedRows.length,
    mappedRate: pct(mappedRows.length, total),
    mappingCorrectCount,
    mappingAccuracyRate: pct(mappingCorrectCount, mappedRows.length),
    expectedNotApplicableCount: expectedNotApplicable.length,
    fallbackCorrectCount,
    fallbackCorrectRate: pct(fallbackCorrectCount, expectedNotApplicable.length),
    unexpectedNaCount,
  };

  const markdown = buildMarkdown({ model, runDate, rows, summary });
  fs.mkdirSync(path.dirname(RESULTS_PATH), { recursive: true });
  fs.writeFileSync(RESULTS_PATH, markdown, 'utf8');

  console.log('\n=== Summary ===');
  console.log(JSON.stringify({ model, runDate, summary }, null, 2));
  console.log(`\nWrote ${RESULTS_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
