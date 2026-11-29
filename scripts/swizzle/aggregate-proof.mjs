// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Merge `run-proof.mjs` slice reports into one machine-readable acceptance
 * matrix. Pass the report JSON files in the order they were produced; when two
 * runs cover the same target the later run is kept as the target's latest
 * evidence and the earlier one is preserved under `history`.
 *
 * Usage:
 *   node scripts/swizzle/aggregate-proof.mjs slice-1.json ... > matrix.json
 */
import {lstatSync, readFileSync, realpathSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';

function firstLine(error) {
  return error?.split('\n').find(Boolean)?.slice(0, 500) ?? null;
}

function summarizeStep(step) {
  return step.status + (step.reason ? `:${step.reason}` : '');
}

function summarizeTarget(result, report) {
  const failed = result.steps.find(step => step.status === 'failed');
  const chromium = result.steps.find(step => step.name === 'chromium');
  return {
    key: result.key,
    slice: result.slice,
    packageName: result.packageName,
    component: result.component,
    status: result.status,
    failedStep: failed?.name ?? null,
    error: firstLine(failed?.error),
    steps: Object.fromEntries(result.steps.map(step => [step.name, summarizeStep(step)])),
    chromiumEvidence: chromium?.status === 'passed' ? 'real-browser' : chromium?.status ?? 'missing',
    planSha256: report.planSha256 ?? null,
    registrySha256: report.registrySha256 ?? null,
    chromiumRun: report.chromium === true,
  };
}

export function aggregateSwizzleProof(files) {
  const latest = new Map();
  const inputs = [];
  for (const file of files) {
    const report = JSON.parse(readFileSync(file, 'utf8'));
    if (report.type !== 'swizzle.vue-proof' || !Array.isArray(report.results)) {
      throw new Error(`Not a swizzle.vue-proof report: ${file}`);
    }
    inputs.push({
      file,
      slice: report.slice ?? null,
      status: report.status,
      chromium: report.chromium === true,
      passed: report.passed,
      failed: report.failed,
      planSha256: report.planSha256 ?? null,
      registrySha256: report.registrySha256 ?? null,
    });
    for (const result of report.results) {
      const row = summarizeTarget(result, report);
      const previous = latest.get(result.key);
      if (previous) {
        row.history = [...(previous.history ?? []), {
          status: previous.status, failedStep: previous.failedStep, error: previous.error,
          steps: previous.steps, chromiumEvidence: previous.chromiumEvidence,
        }];
      }
      latest.set(result.key, row);
    }
  }
  const rows = [...latest.values()].sort((a, b) => a.key.localeCompare(b.key));
  const counts = {};
  for (const row of rows) {
    const bucket = counts[row.packageName] ??= {total: 0, passed: 0, failed: 0};
    bucket.total += 1;
    bucket[row.status === 'passed' ? 'passed' : 'failed'] += 1;
  }
  return {
    type: 'syntrofic.swizzle-acceptance-matrix',
    summary: {
      total: rows.length,
      passed: rows.filter(row => row.status === 'passed').length,
      failed: rows.filter(row => row.status === 'failed').length,
      chromiumPassed: rows.filter(row => row.chromiumEvidence === 'real-browser').length,
      byPackage: counts,
    },
    inputs,
    results: rows,
  };
}

async function main() {
  const {positionals} = parseArgs({allowPositionals: true, options: {}});
  if (positionals.length === 0) {
    throw new Error('Usage: aggregate-proof.mjs REPORT...');
  }
  console.log(JSON.stringify(aggregateSwizzleProof(positionals), null, 2));
}

if (process.argv[1] && lstatSync(process.argv[1], {throwIfNoEntry: false}) &&
    import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
