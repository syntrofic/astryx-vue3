#!/usr/bin/env node

import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildStorybookSnapshot} from '../a11y-story-snapshot.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(HERE, '../../..');
const playground = path.join(root, 'apps/playground');
const audit = path.join(HERE, 'rtl-audit.mjs');

function parseArgs(argv) {
  const options = {
    output: path.join(root, 'test-results/rtl-final/full-matrix'),
    shards: 6,
    parallel: 2,
  };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--output') options.output = path.resolve(argv[++index]);
    else if (argv[index] === '--shards') options.shards = Number(argv[++index]);
    else if (argv[index] === '--parallel') options.parallel = Number(argv[++index]);
    else throw new Error(`Unknown option: ${argv[index]}`);
  }
  if (!Number.isSafeInteger(options.shards) || options.shards < 1) throw new Error('--shards must be a positive integer');
  if (!Number.isSafeInteger(options.parallel) || options.parallel < 1) throw new Error('--parallel must be a positive integer');
  return options;
}

function runNode(args, logFile) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(logFile);
    const child = spawn(process.execPath, args, {cwd: root, stdio: ['ignore', 'pipe', 'pipe']});
    child.stdout.pipe(output);
    child.stderr.pipe(output);
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      output.end();
      if (code === 0) resolve();
      else reject(new Error(`${args.join(' ')} exited with ${signal ?? code}; see ${logFile}`));
    });
  });
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const shardDir = path.join(options.output, 'shards');
  fs.rmSync(options.output, {recursive: true, force: true});
  fs.mkdirSync(shardDir, {recursive: true});
  const snapshot = await buildStorybookSnapshot({
    playground,
    workspace: root,
    log: message => console.error(message),
  });
  const manifest = {
    type: 'syntrofic.rtl-full-matrix/v1',
    startedAt: new Date().toISOString(),
    shards: options.shards,
    parallel: options.parallel,
    snapshotTreeDigest: snapshot.treeDigest,
    buildAttempts: snapshot.attempts,
    shardLogs: [],
  };
  try {
    const indexes = Array.from({length: options.shards}, (_, index) => index + 1);
    for (let start = 0; start < indexes.length; start += options.parallel) {
      const batch = indexes.slice(start, start + options.parallel);
      await Promise.all(batch.map(index => {
        const shardOutput = path.join(shardDir, `rtl-shard-${index}.json`);
        const logFile = path.join(options.output, `rtl-shard-${index}.log`);
        manifest.shardLogs.push(path.relative(root, logFile));
        return runNode([
          audit,
          '--storybook-dir', snapshot.directory,
          '--shard', `${index}/${options.shards}`,
          '--shard-output', shardOutput,
          '--output', path.join(options.output, `shard-${index}-report-unused.json`),
          '--concurrency', '1',
        ], logFile);
      }));
    }
    const report = path.join(options.output, 'rtl-audit-report.json');
    const mergeLog = path.join(options.output, 'merge.log');
    await runNode([
      audit,
      '--storybook-dir', snapshot.directory,
      '--merge-shards', shardDir,
      '--output', report,
    ], mergeLog);
    manifest.completedAt = new Date().toISOString();
    manifest.report = path.relative(root, report);
    manifest.status = 'passed';
    fs.writeFileSync(path.join(options.output, 'matrix-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`RTL full matrix passed: ${report}`);
  } finally {
    fs.rmSync(snapshot.directory, {recursive: true, force: true});
  }
}

main().catch(error => {
  console.error(error?.message ?? error);
  process.exitCode = 1;
});
