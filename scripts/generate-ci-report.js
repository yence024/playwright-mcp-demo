#!/usr/bin/env node
/**
 * CI Test Reporting Dashboard generator.
 *
 * Reads Playwright's JSON reporter output (one file per matrix shard/browser,
 * e.g. test-results/results-chromium.json) plus the previous run's summary
 * (if uploaded/downloaded as an artifact) and renders a GitHub Actions Job
 * Summary dashboard as Markdown, following the structure defined in
 * .github/ci-report-guidelines.md.
 *
 * Usage: node scripts/generate-ci-report.js
 *
 * Reads:
 *   - test-results/results*.json          Playwright JSON reporter output (required)
 *   - test-results/previous-summary.json  Stats from the last run, for trends (optional)
 *
 * Writes:
 *   - $GITHUB_STEP_SUMMARY (or ./ci-report.md if unset)  Markdown dashboard
 *   - test-results/current-summary.json  Stats snapshot for the next run's trend comparison
 */
'use strict';

const fs = require('fs');
const path = require('path');

const RESULTS_DIR = path.resolve(__dirname, '..', 'test-results');
const PREVIOUS_SUMMARY_PATH = path.join(RESULTS_DIR, 'previous-summary.json');
const CURRENT_SUMMARY_PATH = path.join(RESULTS_DIR, 'current-summary.json');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function findResultFiles() {
  if (!fs.existsSync(RESULTS_DIR)) return [];
  return fs
    .readdirSync(RESULTS_DIR)
    .filter((name) => /^results.*\.json$/.test(name))
    .map((name) => path.join(RESULTS_DIR, name));
}

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return 'n/a';
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

function progressBar(percent, width = 20) {
  const filled = Math.round((percent / 100) * width);
  const empty = width - filled;
  return '█'.repeat(Math.max(filled, 0)) + '░'.repeat(Math.max(empty, 0)) + ` ${percent.toFixed(1)}%`;
}

function statusEmoji(ok) {
  return ok ? '✅' : '❌';
}

/**
 * Recursively walk a Playwright JSON reporter "suites" tree, yielding one
 * flattened record per test result (a test can have multiple retries; only
 * the last result is treated as authoritative, earlier ones are visible via
 * `retry` count for flaky detection).
 */
function* walkTests(suites, filePath, projectName) {
  for (const suite of suites ?? []) {
    if (suite.suites) yield* walkTests(suite.suites, filePath, projectName ?? suite.project);
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        const project = test.projectName || projectName || 'default';
        const results = test.results ?? [];
        const last = results[results.length - 1];
        if (!last) continue;
        yield {
          id: spec.id || `${suite.title}-${spec.title}`,
          title: spec.title,
          suiteTitle: suite.title,
          project,
          status: test.status, // 'expected' | 'unexpected' | 'flaky' | 'skipped'
          retries: results.length - 1,
          durationMs: results.reduce((sum, r) => sum + (r.duration || 0), 0),
          error: last.error?.message,
          sourceFile: filePath,
          attachments: last.attachments ?? [],
        };
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Aggregate all shard/browser JSON reports
// ---------------------------------------------------------------------------

function aggregate(resultFiles) {
  const tests = [];
  const byBrowser = new Map();
  let totalConfigDurationMs = 0;

  for (const file of resultFiles) {
    let report;
    try {
      report = readJson(file);
    } catch {
      continue; // tolerate partial/corrupt shard output
    }

    totalConfigDurationMs += report.stats?.duration ?? 0;

    for (const test of walkTests(report.suites, file)) {
      tests.push(test);
      const browserStats = byBrowser.get(test.project) ?? { passed: 0, failed: 0, skipped: 0, flaky: 0 };
      if (test.status === 'expected') browserStats.passed++;
      else if (test.status === 'unexpected') browserStats.failed++;
      else if (test.status === 'skipped') browserStats.skipped++;
      else if (test.status === 'flaky') {
        browserStats.flaky++;
        browserStats.passed++; // flaky tests ultimately passed on retry
      }
      byBrowser.set(test.project, browserStats);
    }
  }

  const totals = {
    total: tests.length,
    passed: tests.filter((t) => t.status === 'expected' || t.status === 'flaky').length,
    failed: tests.filter((t) => t.status === 'unexpected').length,
    skipped: tests.filter((t) => t.status === 'skipped').length,
    flaky: tests.filter((t) => t.status === 'flaky').length,
  };
  totals.passRate = totals.total > 0 ? (totals.passed / totals.total) * 100 : 100;

  return { tests, byBrowser, totals, totalConfigDurationMs };
}

// ---------------------------------------------------------------------------
// Section builders
// ---------------------------------------------------------------------------

function buildPipelineSummary(env, overallPassed, durationMs) {
  return [
    '## 📊 Pipeline Summary',
    '',
    '| Metric | Value |',
    '|---------|------|',
    `| Workflow | ${env.workflow} |`,
    `| Status | ${statusEmoji(overallPassed)} ${overallPassed ? 'Passed' : 'Failed'} |`,
    `| Branch | ${env.branch} |`,
    `| Commit | [\`${env.shortSha}\`](${env.commitUrl}) |`,
    `| Triggered By | ${env.actor} |`,
    `| Duration | ${formatDuration(durationMs)} |`,
    `| Environment | ${env.testEnv} |`,
    `| Browser(s) | ${env.browsers} |`,
    '',
  ].join('\n');
}

function buildTestExecutionSummary(totals) {
  return [
    '## 🧪 Test Execution Summary',
    '',
    '| Category | Count |',
    '|----------|------:|',
    `| Total Tests | ${totals.total} |`,
    `| ✅ Passed | ${totals.passed} |`,
    `| ❌ Failed | ${totals.failed} |`,
    `| ⚠️ Skipped | ${totals.skipped} |`,
    `| 🔁 Flaky | ${totals.flaky} |`,
    `| Pass Rate | ${totals.passRate.toFixed(1)}% |`,
    '',
    progressBar(totals.passRate),
    '',
  ].join('\n');
}

function buildBrowserCoverage(byBrowser) {
  if (byBrowser.size === 0) return '';
  const rows = [...byBrowser.entries()].map(([browser, s]) => {
    const ok = s.failed === 0;
    return `| ${browser} | ${statusEmoji(ok)} | ${s.passed} | ${s.failed} |`;
  });
  return [
    '## 🌐 Browser Coverage',
    '',
    '| Browser | Status | Passed | Failed |',
    '|----------|--------|--------|--------|',
    ...rows,
    '',
  ].join('\n');
}

function buildFailedTests(tests, env) {
  const failed = tests.filter((t) => t.status === 'unexpected');
  if (failed.length === 0) {
    return ['## ❌ Failed Tests', '', '_No failed tests 🎉_', ''].join('\n');
  }

  const rows = failed.map((t, i) => {
    const errorSummary = (t.error || 'See report for details').split('\n')[0].slice(0, 120);
    const reportLink = `${env.artifactsNote}`;
    return `| ${t.suiteTitle || 'TEST'}-${i + 1} | ${t.title} (${t.project}) | ${errorSummary} | ${reportLink} |`;
  });

  return [
    '## ❌ Failed Tests',
    '',
    '| Test | Name | Error | Evidence |',
    '|------|------|-------|----------|',
    ...rows,
    '',
    '> Screenshots, videos and traces for failed tests are bundled in the `test-results` artifact; open `trace.zip` with `npx playwright show-trace`.',
    '',
  ].join('\n');
}

function buildArtifactLinks(env) {
  return [
    '## 📦 Artifact Links',
    '',
    `- 📄 [Playwright HTML Report](${env.runUrl}) (see **Artifacts** section of this run)`,
    '- 🔍 Playwright Trace — inside `test-results-*` artifact (`trace.zip`)',
    '- 🎥 Videos — inside `test-results-*` artifact',
    '- 🖼️ Screenshots — inside `test-results-*` artifact',
    `- 📝 Logs — [workflow run #${env.runNumber}](${env.runUrl})`,
    '',
  ].join('\n');
}

function buildEnvironment(env) {
  return [
    '## ⚙️ Environment',
    '',
    '| Variable | Value |',
    '|----------|-------|',
    `| Base URL | ${env.baseUrl} |`,
    `| Node | ${env.nodeVersion} |`,
    `| Playwright | ${env.playwrightVersion} |`,
    `| OS | ${env.os} |`,
    '',
  ].join('\n');
}

function buildPerformance(tests) {
  const timed = tests.filter((t) => Number.isFinite(t.durationMs));
  if (timed.length === 0) return '';

  const avgMs = timed.reduce((sum, t) => sum + t.durationMs, 0) / timed.length;
  const slowest = [...timed].sort((a, b) => b.durationMs - a.durationMs).slice(0, 10);
  const bySuite = new Map();
  for (const t of timed) {
    bySuite.set(t.suiteTitle, (bySuite.get(t.suiteTitle) || 0) + t.durationMs);
  }
  const slowestSuite = [...bySuite.entries()].sort((a, b) => b[1] - a[1])[0];

  const rows = slowest.map(
    (t, i) => `| ${i + 1} | ${t.title} (${t.project}) | ${formatDuration(t.durationMs)} |`
  );

  return [
    '## ⏱️ Performance',
    '',
    `- Average test duration: **${formatDuration(avgMs)}**`,
    `- Longest running test: **${slowest[0]?.title ?? 'n/a'}** (${formatDuration(slowest[0]?.durationMs ?? 0)})`,
    `- Slowest suite: **${slowestSuite?.[0] ?? 'n/a'}** (${formatDuration(slowestSuite?.[1] ?? 0)})`,
    '',
    '**Top 10 slowest tests**',
    '',
    '| # | Test | Duration |',
    '|---|------|---------:|',
    ...rows,
    '',
  ].join('\n');
}

function buildQualityGate(totals) {
  const criticalFailures = totals.failed > 0;
  const gatePassed = !criticalFailures;

  const lines = ['## 🚦 Quality Gate', ''];
  if (gatePassed) {
    lines.push(
      '✔️ All Critical Tests Passed',
      '',
      '✔️ No High Severity Failures',
      '',
      '🚀 Pipeline Ready for Deployment'
    );
  } else {
    lines.push(
      '❌ **Deployment Blocked**',
      '',
      '**Reason:**',
      `- ${totals.failed} test(s) failed — review the Failed Tests section above`
    );
  }
  lines.push('');
  return lines.join('\n');
}

function buildTestTrends(current, previous) {
  if (!previous) return '';
  return [
    '## 📈 Test Trends',
    '',
    '| Metric | Previous | Current |',
    '|---------|----------|---------|',
    `| Passed | ${previous.totals.passed} | ${current.totals.passed} |`,
    `| Failed | ${previous.totals.failed} | ${current.totals.failed} |`,
    `| Pass Rate | ${previous.totals.passRate.toFixed(1)}% | ${current.totals.passRate.toFixed(1)}% |`,
    `| Duration | ${formatDuration(previous.durationMs)} | ${formatDuration(current.durationMs)} |`,
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
  const resultFiles = findResultFiles();
  if (resultFiles.length === 0) {
    console.error('No Playwright JSON result files found under test-results/. Nothing to report.');
    process.exitCode = 0;
    return;
  }

  const { tests, byBrowser, totals, totalConfigDurationMs } = aggregate(resultFiles);
  const overallPassed = totals.failed === 0;

  const repo = process.env.GITHUB_REPOSITORY || 'local/repo';
  const serverUrl = process.env.GITHUB_SERVER_URL || 'https://github.com';
  const runId = process.env.GITHUB_RUN_ID || '0';
  const sha = process.env.GITHUB_SHA || 'unknown';

  const env = {
    workflow: process.env.GITHUB_WORKFLOW || 'Playwright Tests',
    branch: process.env.GITHUB_REF_NAME || 'unknown',
    shortSha: sha.slice(0, 7),
    commitUrl: `${serverUrl}/${repo}/commit/${sha}`,
    actor: process.env.GITHUB_ACTOR || 'unknown',
    testEnv: process.env.TEST_ENV || 'prod',
    browsers: [...byBrowser.keys()].join(', ') || 'chromium',
    runUrl: `${serverUrl}/${repo}/actions/runs/${runId}`,
    runNumber: process.env.GITHUB_RUN_NUMBER || runId,
    baseUrl: process.env.BASE_URL || 'n/a',
    nodeVersion: process.version,
    playwrightVersion: (() => {
      try {
        return require('@playwright/test/package.json').version;
      } catch {
        return 'n/a';
      }
    })(),
    os: process.platform === 'linux' ? 'Ubuntu Latest' : process.platform,
    artifactsNote: 'See `test-results-*` artifact',
  };

  let previous = null;
  if (fs.existsSync(PREVIOUS_SUMMARY_PATH)) {
    try {
      previous = readJson(PREVIOUS_SUMMARY_PATH);
    } catch {
      previous = null;
    }
  }

  const sections = [
    '# 🚀 CI Pipeline Dashboard',
    '',
    buildPipelineSummary(env, overallPassed, totalConfigDurationMs),
    buildTestExecutionSummary(totals),
    buildBrowserCoverage(byBrowser),
    buildFailedTests(tests, env),
    buildArtifactLinks(env),
    buildEnvironment(env),
    buildPerformance(tests),
    buildQualityGate(totals),
    buildTestTrends({ totals, durationMs: totalConfigDurationMs }, previous),
  ].filter(Boolean);

  const markdown = sections.join('\n');

  const summaryPath = process.env.GITHUB_STEP_SUMMARY || path.resolve(__dirname, '..', 'ci-report.md');
  fs.appendFileSync(summaryPath, markdown + '\n');

  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  fs.writeFileSync(
    CURRENT_SUMMARY_PATH,
    JSON.stringify({ totals, durationMs: totalConfigDurationMs }, null, 2)
  );

  console.log(`CI report written to ${summaryPath}`);
  if (!overallPassed) {
    console.error(`Quality gate failed: ${totals.failed} test(s) failed.`);
  }
}

main();
