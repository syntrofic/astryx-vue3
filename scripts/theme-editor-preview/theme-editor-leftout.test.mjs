// The leftOut port (scripts/theme-editor-leftout.mjs) replayed against the
// pinned oracle bytes, fast: leftout-oracle-probe.txt holds the pinned
// Astryx 0.7.17 leftOut of the base matrix byte for byte (one-space JSON);
// leftout-oracle-probe.generated.json holds the extended matrix — the
// scoping gates and the gates that shrink or suppress a list — with the
// oracle's own saved settings rows per case. The replay builds the setting
// row and the committed settings as the oracle's set pipeline produced
// them and compares byte for byte. No oracle run, no compile.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {oraclePropertyChecksInput} from '../theme-editor-property-checks.mjs';
import {leftOutParts} from '../theme-editor-leftout.mjs';
import {oracleToSyntrofic} from '../theme-editor-command.mjs';

const preview = fileURLToPath(new URL('.', import.meta.url));

/** The setting row as the pipeline saves it for one probe command (fresh theme: typed values are the saved ones for every base case). */
function rowFromArgs(args, settingsAfter) {
  const [, , thing, value, ...rest] = args;
  const scope = {};
  for (const flag of ['on', 'when', 'state']) {
    const at = rest.indexOf(`--${flag}`);
    if (at >= 0) scope[flag] = rest[at + 1];
  }
  // The saved row in the oracle's own settings after the probe, when the
  // pin holds it: the value as normalized (a corners size in plain form).
  const saved = (settingsAfter ?? []).find(
    x => x.thing === thing &&
      (x.on ?? undefined) === scope.on &&
      (x.when ?? undefined) === scope.when &&
      (x.state ?? undefined) === scope.state,
  );
  const source = saved?.source ?? (thing === 'corners' || thing === 'spacing' ? 'dial' : thing.startsWith('--') ? 'token' : 'property');
  return {
    thing,
    value: saved?.value ?? value,
    source,
    ...scope,
  };
}

test('leftOut replays the pinned base matrix byte for byte', () => {
  const input = oraclePropertyChecksInput();
  const text = readFileSync(join(preview, 'leftout-oracle-probe.txt'), 'utf8');
  const re = /=== oracle (\[[^\n]*\])\nstatus \d+\nleftOut: (\[[\s\S]*?)(?=\n=== oracle |\n?$)/g;
  const cases = [];
  let m;
  while ((m = re.exec(text))) cases.push({args: JSON.parse(m[1]), pinned: m[2].trim()});
  assert.equal(cases.length, 8, 'the pin file holds the eight base cases');
  const mismatches = [];
  for (const c of cases) {
    const [sub, slug] = c.args;
    const row = rowFromArgs(c.args, null);
    const data = {settings: [row]};
    const out = leftOutParts(input, slug, data, sub, row);
    const serialized = JSON.stringify(out, null, 1).trim();
    if (serialized !== oracleToSyntrofic(c.pinned)) {
      const a = serialized.split('\n');
      const b = c.pinned.split('\n');
      const at = a.findIndex((x, i) => x !== b[i]);
      mismatches.push({args: c.args.join(' '), firstDiff: {line: at, mine: a[at], pinned: b[at]}, mine: serialized.slice(0, 400)});
    }
  }
  assert.deepEqual(mismatches, []);
});

test('leftOut replays the extended matrix against the oracle’s saved settings', () => {
  const input = oraclePropertyChecksInput();
  const pin = JSON.parse(readFileSync(join(preview, 'leftout-oracle-probe.generated.json'), 'utf8'));
  const mismatches = [];
  for (const record of pin.records) {
    if (record.status !== 0) continue;
    const [sub, slug] = record.args;
    const row = rowFromArgs(record.args, record.settingsAfter);
    // The committed settings the oracle's leftOutParts read: the rows as
    // saved once the probe ran (the probe row among them).
    const data = {settings: record.settingsAfter ?? [row]};
    const out = leftOutParts(input, slug, data, sub, row);
    if (JSON.stringify(out) !== oracleToSyntrofic(JSON.stringify(record.leftOut))) {
      mismatches.push({
        label: record.label,
        args: record.args.join(' '),
        oracle: record.leftOut,
        mine: out,
      });
    }
  }
  assert.deepEqual(mismatches, []);
});
