// Copyright (c) Meta Platforms, Inc. and affiliates.
// Reads the release-swizzle-proof job and SWIZZLE_PROOF summary contracts from Astryx 0.7.17.

import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {swizzleSliceCount as sliceCount} from './plan-swizzle-proof.mjs';

const fullSha = /^[a-f0-9]{40}$/;
const slicePrefix = 'release-swizzle-proof (';
const expectedSteps = [
  'Install Chromium for the swizzle proof',
  'Prove every swizzle target in this slice',
];

function isId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function readSummary(bytes, slice) {
  const lines = bytes.toString('utf8').split(/\r?\n/);
  if (lines.some(line => /(?:^|\s)SWIZZLE_PROOF_FAIL\s/.test(line))) {
    throw new Error(`Swizzle slice ${slice} logged a failed target.`);
  }
  const summaries = lines.flatMap(line => {
    const found = /(?:^|\s)SWIZZLE_PROOF (\{.*\})\s*$/.exec(line);
    return found ? [JSON.parse(found[1])] : [];
  });
  if (summaries.length !== 1) throw new Error(`Expected one summary for swizzle slice ${slice}.`);
  const {slice: label, offered, affected, failed, reason} = summaries[0];
  if (label !== `${slice}/${sliceCount}` || !Number.isSafeInteger(offered) || offered < 0 ||
      affected !== offered || failed !== 0 || reason !== 'every target was asked for') {
    throw new Error(`Swizzle slice ${slice} did not report full passing coverage.`);
  }
  return offered;
}

/** Validate retained Actions API responses and matching job log snapshots. */
export function verifySwizzleEvidence({run, jobs, jobsUrl, readLog, repository, sha}) {
  if (!fullSha.test(sha) || run?.head_sha !== sha || run.repository?.full_name !== repository ||
      run.path !== '.github/workflows/ci.yml' || run.event !== 'workflow_dispatch' ||
      run.status !== 'completed' || run.conclusion !== 'success' || !isId(run.id) || !isId(run.run_attempt)) {
    throw new Error('Expected a completed, passing pinned CI run for the requested repository and commit.');
  }
  const endpoint = new URL(jobsUrl);
  if (endpoint.origin !== 'https://api.github.com' || endpoint.username || endpoint.password ||
      endpoint.pathname !== `/repos/${repository}/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs`) {
    throw new Error('The retained jobs response must be from the exact attempt endpoint.');
  }
  const slices = jobs?.jobs?.filter(job => job.name?.startsWith(slicePrefix)) ?? [];
  if (slices.length !== sliceCount || new Set(slices.map(job => job.id)).size !== sliceCount) {
    throw new Error(`Expected ${sliceCount} distinct release-swizzle-proof jobs.`);
  }
  const coverage = [];
  for (let slice = 1; slice <= sliceCount; slice += 1) {
    const job = slices.find(item => item.name === `${slicePrefix}${slice}/${sliceCount})`);
    if (!job || !isId(job.id) || job.run_id !== run.id ||
        (job.run_attempt != null && job.run_attempt !== run.run_attempt) ||
        job.head_sha !== sha || job.status !== 'completed' || job.conclusion !== 'success' ||
        !expectedSteps.every(name => job.steps?.some(step =>
          step.name === name && step.status === 'completed' && step.conclusion === 'success'))) {
      throw new Error(`Missing passing full-browser swizzle job ${slice}/${sliceCount} from this attempt.`);
    }
    const bytes = readLog(job.id);
    coverage.push({
      slice,
      jobId: job.id,
      targets: readSummary(bytes, slice),
      logSha256: createHash('sha256').update(bytes).digest('hex'),
    });
  }
  const counts = coverage.map(slice => slice.targets);
  const targets = counts.reduce((sum, count) => sum + count, 0);
  if (!Number.isSafeInteger(targets) || targets === 0 || Math.max(...counts) - Math.min(...counts) > 1) {
    throw new Error('Swizzle proof summaries do not describe a complete round-robin target split.');
  }
  return {repository, sha, runId: run.id, attempt: run.run_attempt, targets, slices: coverage};
}

function main() {
  const {values} = parseArgs({options: {
    run: {type: 'string'}, jobs: {type: 'string'}, 'jobs-url': {type: 'string'}, logs: {type: 'string'},
    repository: {type: 'string'}, sha: {type: 'string'},
  }});
  const {run, jobs, 'jobs-url': jobsUrl, logs, repository, sha} = values;
  if (!run || !jobs || !jobsUrl || !logs || !repository || !fullSha.test(sha)) {
    throw new Error('Usage: verify-swizzle-evidence.mjs --run FILE --jobs FILE --jobs-url URL --logs DIRECTORY --repository OWNER/REPO --sha COMMIT');
  }
  const result = verifySwizzleEvidence({
    run: JSON.parse(readFileSync(run, 'utf8')),
    jobs: JSON.parse(readFileSync(jobs, 'utf8')),
    jobsUrl,
    readLog: id => readFileSync(join(logs, `${id}.log`)),
    repository, sha,
  });
  console.log(JSON.stringify(result));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
