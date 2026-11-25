import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {COMPONENT_PACKAGE_NAMES} from './component-packages.mjs';
import {validateRtlReport} from './rtl-report-completion.mjs';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node rtl-ci-report.mjs <shard-directory> <report-directory>');
const plan = JSON.parse(process.env.RTL_PACKAGES ?? 'null');
const full = process.env.RTL_FULL_SCOPE === 'true' || process.env.GITHUB_EVENT_NAME === 'workflow_dispatch';
if (!Array.isArray(plan) || plan.length !== COMPONENT_PACKAGE_NAMES.length) throw new Error('Missing RTL package scope');
for (const [index, pkg] of plan.entries()) {
  const packageName = COMPONENT_PACKAGE_NAMES[index];
  const expectedParts = pkg.shouldRun ? (packageName === 'core' ? (full ? 6 : 3) : 1) : 0;
  if (pkg.packageName !== packageName || typeof pkg.shouldRun !== 'boolean' || typeof pkg.filter !== 'string' ||
      pkg.parts !== expectedParts || (full && (!pkg.shouldRun || pkg.filter))) throw new Error(`Invalid RTL scope for ${packageName}`);
}

mkdirSync(output, {recursive: true});
writeFileSync(join(output, 'scope.json'), JSON.stringify(plan, null, 2) + '\n');
const active = plan.filter(pkg => pkg.shouldRun);
if (process.env.RTL_SCAN_RESULT !== (active.length ? 'success' : 'skipped')) {
  throw new Error(`RTL scan had unexpected job status ${process.env.RTL_SCAN_RESULT}`);
}
if (!active.length) console.log('No changed RTL components or harness files.');
else {
  const artifacts = readdirSync(input).sort();
  const expected = active.flatMap(({packageName, parts}) =>
    Array.from({length: parts}, (_, index) => `vue-rtl-shard-${packageName}-${index + 1}`)).sort();
  if (JSON.stringify(artifacts) !== JSON.stringify(expected)) throw new Error('RTL shard artifacts do not match the scheduled package parts');
}

const runner = fileURLToPath(new URL('./rtl-audit.mjs', import.meta.url));
const incomplete = [];
for (const {packageName, filter, parts} of active) {
  const directory = join(input, packageName);
  mkdirSync(directory, {recursive: true});
  for (let part = 1; part <= parts; part++) {
    renameSync(join(input, `vue-rtl-shard-${packageName}-${part}`), join(directory, String(part)));
  }
  const reportPath = join(output, `${packageName}.json`);
  try {
    let findings = false;
    try {
      execFileSync(process.execPath, [runner, '--packages', packageName, '--filter', filter,
        '--merge-shards', directory, '--output', reportPath], {stdio: 'inherit'});
    } catch (error) {
      if (error.status !== 1) throw error;
      findings = true;
    }
    const report = JSON.parse(readFileSync(reportPath, 'utf8'));
    const result = validateRtlReport(report, {packageName, filter});
    if (!result.ok) throw new Error(result.message);
    console.log(result.message);
    if (findings) console.log(`::warning::RTL findings for ${packageName}. See the package report.`);
  } catch (error) {
    incomplete.push(`${packageName}: ${error.message}`);
  }
}
if (incomplete.length) throw new Error(`Incomplete RTL evidence:\n${incomplete.join('\n')}`);
