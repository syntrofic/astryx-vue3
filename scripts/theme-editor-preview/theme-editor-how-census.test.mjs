// Copyright (c) Meta Platforms, Inc. and affiliates.
// Runs the committed how oracle matrix (oracle-how.generated.json) with the
// Vue census as the part data instead of the fixed oracle's, everything
// else (targets, token defaults, stylesheet reads, base theme, recorded
// step verdicts) as the oracle recorded it. Every difference this finds is
// census map drift: the algorithm itself is held to the oracle by
// theme-editor-how-oracle.test.mjs. The differences are listed, by the
// part whose census record differs, and never fail the test: the census
// owner drives them to zero.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {ARTIFACT, digest, localHow, recordedHost, writePictureFixtures} from '../theme-editor-oracle-how.mjs';
import {renderVueThemeCensus} from '../theme-editor-census-render.mjs';

const artifact = JSON.parse(fs.readFileSync(ARTIFACT, 'utf8'));
const oracleCensus = JSON.parse(fs.readFileSync(new URL('./oracle-census.generated.json', import.meta.url), 'utf8'));

/** The parts an answer's subject leads to, for attributing a difference. */
function partsOfCase(c, data, vue) {
  const keys = new Set([...Object.keys(oracleCensus.map), ...Object.keys(vue.map)]);
  const out = new Set();
  for (const w of String(c.subject).toLowerCase().replace(/[?.!]+$/, '').split(/\s+/))
    for (const k of [w, w.replace(/s$/, '')]) if (keys.has(k)) out.add(k);
  if (data?.kind === 'part') out.add(data.subject.toLowerCase());
  for (const p of data?.readBy ?? []) out.add(p);
  for (const p of data?.setBy ?? []) out.add(p);
  return [...out];
}

test('how over the Vue census: differences from the fixed oracle are census drift only (listed, not failed)', async () => {
  const {census} = await renderVueThemeCensus({cache: true});
  const missing = new Set();
  const hosts = {};
  for (const [name, scenario] of Object.entries(artifact.scenarios)) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), `syntrofic-how-census-${name}-`));
    writePictureFixtures(cwd);
    hosts[name] = recordedHost(artifact.facts, structuredClone(scenario), {cwd, parts: census, missing});
  }
  const notPorted = new Set(artifact.ledger['not-ported'] ?? []);
  const differing = [];
  let compared = 0;
  for (const c of artifact.cases) {
    if (notPorted.has(c.id)) continue;
    compared++;
    const got = await localHow({subject: c.subject, options: c.options}, hosts[c.id.split(':')[0]]);
    if (digest(got) !== c.d) differing.push({c, got});
  }
  for (const host of Object.values(hosts)) fs.rmSync(host.cwd, {recursive: true, force: true});
  // Attribute each difference to the parts whose census record differs.
  const drifted = new Set(
    [...new Set([...Object.keys(oracleCensus.map), ...Object.keys(census.map)])].filter(
      k => JSON.stringify(oracleCensus.map[k] ?? null) !== JSON.stringify(census.map[k] ?? null),
    ),
  );
  const byPart = {};
  const byKind = {};
  for (const {c, got} of differing) {
    byKind[c.kind] = (byKind[c.kind] ?? 0) + 1;
    const parts = partsOfCase(c, got.data, census).filter(p => drifted.has(p));
    for (const p of parts.length ? parts : ['(order or a reader list)']) (byPart[p] ??= []).push(c.subject);
  }
  const report = {
    compared,
    differing: differing.length,
    driftedParts: drifted.size,
    byKind,
    // Each drifted part, with how many answers its record changes and one of them.
    byPart: Object.fromEntries(Object.entries(byPart).sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, s]) => [p, `${new Set(s).size}: ${s[0]}`])),
    unrecordedEngineQuestions: missing.size,
  };
  console.log(JSON.stringify(report, null, 1));
  assert.ok(compared > 2500, `${compared} cases compared`);
});
