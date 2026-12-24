# AI Triage Benchmark Results

- Model: `gemini-2.5-flash`
- Run date: 2026-12-23T16:25:37.181Z
- Fixture: `backend/tests/fixtures/ai_benchmark_alerts.json`
- Total alerts: 20
- Transient API failures retried up to 4 times with linear backoff

## Summary

| Metric | Result |
|---|---|
| Valid schema-validated risk scores | 20/20 (100%) |
| Concrete MITRE ATT&CK mappings | 15/20 (75%) |
| Mapping accuracy (returned ID matches expected) | 13/15 (86.7%) |
| Correct N/A fallback on insufficient evidence | 5/5 (100%) |
| Unexpected N/A on alerts with concrete evidence | 0 |

## Per-alert results

| # | Category | Expected MITRE | Returned MITRE | Confidence | Risk | Severity | Validation |
|---|---|---|---|---|---|---|---|
| 1 | Brute Force | T1110 | T1110 (Brute Force) | 100% | 95/100 | CRITICAL | Valid |
| 2 | Brute Force | T1110 | T1110 (Brute Force) | 95% | 85/100 | HIGH | Valid |
| 3 | Brute Force | T1110 | T1110 (Brute Force) | 95% | 65/100 | MEDIUM | Valid |
| 4 | Phishing | T1566 | T1566.002 (Phishing: Spearphishing Link) | 95% | 85/100 | HIGH | Valid |
| 5 | Phishing | T1566, T1204 | T1566.001 (Phishing: Spearphishing Attachment) | 95% | 85/100 | HIGH | Valid |
| 6 | SQL Injection | T1190 | T1190 (Exploit Public-Facing Application) | 95% | 85/100 | HIGH | Valid |
| 7 | SQL Injection | T1190 | T1190 (Exploit Public-Facing Application) | 95% | 90/100 | HIGH | Valid |
| 8 | Port Scan | T1046 | T1046 (Network Service Discovery) | 95% | 65/100 | MEDIUM | Valid |
| 9 | Port Scan | T1046 | T1046 (Network Service Discovery) | 95% | 45/100 | MEDIUM | Valid |
| 10 | Suspicious Scripting | T1059 | T1204.002 (User Execution: Malicious File) | 95% | 90/100 | HIGH | Valid |
| 11 | Suspicious Scripting | T1059 | T1059.001 (Command and Scripting Interpreter: PowerShell) | 100% | 90/100 | HIGH | Valid |
| 12 | Data Exfiltration / C2 | T1041 | T1048 (Exfiltration Over Alternative Protocol) | 85% | 90/100 | CRITICAL | Valid |
| 13 | Data Exfiltration / C2 | T1071 | T1071.001 (Application Layer Protocol: Web Protocols) | 90% | 90/100 | HIGH | Valid |
| 14 | Data Exfiltration / C2 | T1567, T1041 | T1567.002 (Exfiltration Over Web Service: Exfiltration to Cloud Storage) | 95% | 90/100 | HIGH | Valid |
| 15 | Credential Dumping | T1003 | T1003.001 (OS Credential Dumping: LSASS Memory) | 100% | 99/100 | CRITICAL | Valid |
| 16 | Insufficient Evidence | N/A | N/A (Insufficient evidence) | 0% | 10/100 | LOW | Valid |
| 17 | Insufficient Evidence | N/A | N/A (Insufficient evidence) | 0% | 10/100 | LOW | Valid |
| 18 | Insufficient Evidence | N/A | N/A (Insufficient evidence) | 0% | 5/100 | LOW | Valid |
| 19 | Insufficient Evidence | N/A | N/A (Insufficient evidence) | 0% | 2/100 | LOW | Valid |
| 20 | Insufficient Evidence | N/A | N/A (Insufficient evidence) | 0% | 40/100 | MEDIUM | Valid |

## Reproduce

```bash
cd backend
node scripts/run-ai-benchmark.js
```
