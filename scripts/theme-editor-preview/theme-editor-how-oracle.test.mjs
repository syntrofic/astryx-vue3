// Copyright (c) Meta Platforms, Inc. and affiliates.
// Replays the committed fixed-oracle matrix of `theme editor how`
// (oracle-how.generated.json, by scripts/theme-editor-oracle-how.mjs)
// through the local port with the oracle's own project facts and theme
// engine injected (its PartData, targets, token defaults, stylesheet reads,
// base theme and the recorded verdict of every step), so the algorithm is
// held to the fixed CLI independent of the Vue census and the local set
// check. Every case's answer (JSON) and, for the text cases, the text the
// fixed CLI prints must match byte for byte after the Syntrofic command
// words; no case may remain not-ported, and every other recorded
// mismatch/text ledger entry must stay empty.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {ARTIFACT, digest, localHow, recordedHost, writePictureFixtures} from '../theme-editor-oracle-how.mjs';
import {howText} from '../theme-editor-how-text.mjs';

const artifact = JSON.parse(fs.readFileSync(ARTIFACT, 'utf8'));

function hosts() {
  const missing = new Set();
  const out = {};
  for (const [name, scenario] of Object.entries(artifact.scenarios)) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), `syntrofic-how-${name}-`));
    writePictureFixtures(cwd);
    out[name] = recordedHost(artifact.facts, structuredClone(scenario), {cwd, missing});
  }
  return {hosts: out, missing};
}

test('how answers every oracle case as the fixed CLI does (oracle PartData injected)', async () => {
  const {hosts: byScenario, missing} = hosts();
  const mismatch = [];
  const notPorted = [];
  const textMismatch = [];
  let text = 0;
  for (const c of artifact.cases) {
    const scenario = c.id.split(':')[0];
    const got = await localHow({subject: c.subject, options: c.options}, byScenario[scenario]);
    if (digest(got) !== c.d) {
      (got.error?.code === 'ERR_NOT_PORTED' ? notPorted : mismatch).push(c.id);
      continue;
    }
    if (c.t) {
      text++;
      if (digest(howText({type: 'themeEdit.how', data: got.data})) !== c.t) textMismatch.push(c.id);
    }
  }
  for (const host of Object.values(byScenario)) fs.rmSync(host.cwd, {recursive: true, force: true});
  assert.deepEqual([...missing], [], 'every engine question the port asks has a recorded oracle verdict');
  assert.deepEqual(mismatch.sort(), artifact.ledger.mismatch ?? [], 'no answer differs from the fixed CLI');
  assert.deepEqual(textMismatch.sort(), artifact.ledger['text-mismatch'] ?? [], 'no text differs from the fixed CLI');
  assert.deepEqual(notPorted.sort(), [], 'the question reader is ported: no case remains not-ported');
  assert.ok(artifact.cases.length >= 3000, `the matrix has ${artifact.cases.length} cases`);
  assert.ok(text >= 300, `${text} text cases replayed`);
});

test('the committed matrix has no not-ported ledger', async () => {
  assert.deepEqual(artifact.ledger['not-ported'] ?? [], [], 'the question reader is ported');
});

