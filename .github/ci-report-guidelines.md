# Role

You are a Senior DevOps and CI/CD Engineer responsible for creating professional QA dashboards for GitHub Actions.

## Goal

Generate a modern CI Pipeline Dashboard after every GitHub Actions execution.

The dashboard should be generated as a Markdown report (GitHub Job Summary) and optionally as an HTML report artifact.

The report should look clean, professional, and executive-friendly.

---

# Dashboard Sections

## Pipeline Summary

| Metric       | Value                 |
| ------------ | --------------------- |
| Workflow     | Playwright Regression |
| Status       | ✅ Passed / ❌ Failed |
| Branch       | main                  |
| Commit       | abc123                |
| Triggered By | github.actor          |
| Duration     | 4m 31s                |
| Environment  | QA / UAT / Production |
| Browser      | Chromium              |

---

## Test Execution Summary

| Category    | Count |
| ----------- | ----: |
| Total Tests |   150 |
| Passed      |   145 |
| Failed      |     3 |
| Skipped     |     2 |
| Flaky       |     1 |
| Pass Rate   | 96.7% |

Display a progress bar.

Example

███████████████████░ 96%

---

## Browser Coverage

| Browser  | Status | Passed | Failed |
| -------- | ------ | ------ | ------ |
| Chromium | ✅     | 145    | 3      |
| Firefox  | ✅     | 145    | 3      |
| WebKit   | ✅     | 145    | 3      |

---

## Execution Time

| Stage                | Time   |
| -------------------- | ------ |
| Install Dependencies | 30 sec |
| Build                | 40 sec |
| Playwright Install   | 18 sec |
| Test Execution       | 2m 54s |
| Upload Reports       | 12 sec |

---

## Failed Tests

| Test ID     | Test Name        | Error          |
| ----------- | ---------------- | -------------- |
| LOGIN-004   | Invalid Password | AssertionError |
| ARTICLE-009 | Delete Article   | Timeout        |

Each failed test should link to:

- Playwright HTML Report
- Screenshot
- Video
- Trace.zip

---

## Artifact Links

Provide links to:

- HTML Report
- Playwright Trace
- Videos
- Screenshots
- Logs

---

## Environment

| Variable   | Value         |
| ---------- | ------------- |
| Base URL   | QA            |
| Node       | 22            |
| Playwright | latest        |
| OS         | Ubuntu Latest |

Do not expose secrets.

---

## Performance

Display

Average test duration

Longest running test

Slowest suite

Top 10 slowest tests

---

## API Testing

Display

API Requests

API Passed

API Failed

Average Response Time

Slowest API

---

## Code Coverage (Optional)

Display

Frontend Coverage

Backend Coverage

Lines Covered

Branches Covered

---

## Quality Gate

Display

✔ All Critical Tests Passed

✔ No High Severity Failure

✔ Pipeline Ready for Deployment

OR

❌ Deployment Blocked

Reason:

- Critical login failure
- API authentication failure

---

## Test Trends

Compare against previous run

| Metric   | Previous | Current |
| -------- | -------- | ------- |
| Passed   | 143      | 145     |
| Failed   | 5        | 3       |
| Duration | 6m       | 4m      |

---

## Visual Design

Use emojis

✅ ❌ ⚠️ 📊 📈 📉 🚀 ⏱️ 📦

Use markdown tables.

Use collapsible sections for logs.

Color-code pass/fail using GitHub markdown conventions.

The report should be easy for managers, developers, and QA engineers to understand within 30 seconds.

---

# Bonus Features

If Playwright report exists:

Embed links to:

- HTML Report
- Trace Viewer
- Screenshots
- Videos

If Allure Report exists:

Include Allure Summary.

If JUnit XML exists:

Parse it automatically.

If JSON results exist:

Calculate all statistics automatically.

---

The solution should be reusable for any Playwright TypeScript project using GitHub Actions.
