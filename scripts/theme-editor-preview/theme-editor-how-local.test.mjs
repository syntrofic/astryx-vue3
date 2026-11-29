// Copyright (c) Meta Platforms, Inc. and affiliates.
// `syntrofic theme editor how` over the local Vue host, the way the CLI
// calls it (howCall): the project is found from the working folder, the
// part data is the Vue census, the commands are checked by the local
// engine, and every command is written as Syntrofic runs it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {howBlocks, howCall, howText} from '../theme-editor-how.mjs';
import {pictureFixtures} from '../theme-editor-oracle-how.mjs';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const refusal = async promise => {
  try {
    await promise;
  } catch (e) {
    return e;
  }
  return null;
};

test('a lookup answers with Syntrofic commands, checked for the theme it names', async () => {
  const r = await howCall(['corners'], {cwd: repo});
  assert.equal(r.type, 'themeEdit.how');
  assert.equal(r.data.kind, 'aspect');
  assert.equal(r.data.themeChosenBy, 'none');
  assert.match(r.data.themeNote, /made first with: syntrofic theme editor new my-theme --like neutral$/);
  assert.ok(r.data.results[0].commands.includes('syntrofic theme editor set my-theme corners pill'));
  const text = howText(r);
  assert.ok(text.startsWith('kind:          aspect\nsubject:       corners\n'));
  assert.doesNotMatch(text, /astryx experimental|@astryxdesign/);
  assert.equal(howBlocks(r).join('\n\n'), text);
});

test('a part, a token and a list read the Vue census and Core', async () => {
  const card = await howCall(['card'], {cwd: repo});
  assert.equal(card.data.kind, 'part');
  assert.equal(card.data.component, 'Card');
  assert.equal(card.data.group, 'containers');
  assert.ok(card.data.states.includes('hover'));
  const token = await howCall(['--color-accent'], {cwd: repo});
  assert.equal(token.data.source, 'token');
  assert.equal(token.data.tokenType, 'color');
  assert.ok(token.data.readBy.includes('button'));
  assert.ok(token.data.examples.includes("syntrofic theme editor set my-theme --color-accent '#7c3aed'"));
  const dials = await howCall(['dials'], {cwd: repo, list: true});
  assert.equal(dials.data.kind, 'list');
  assert.equal(dials.data.list, 'dials');
  assert.equal(dials.data.items.length, 17);
  const filtered = await howCall(['--list=tokens', 'accent'], {cwd: repo});
  assert.ok(filtered.data.items.every(x => x.name.includes('accent')));
});

test('a picture, a plain-words question, and no project', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-how-local-'));
  const file = path.join(dir, 'rgb.png');
  fs.writeFileSync(file, pictureFixtures()['rgb.png']);
  const pic = await howCall([file, '2'], {cwd: repo});
  assert.equal(pic.data.kind, 'picture');
  assert.deepEqual(pic.data.colors.map(c => c.color), ['#2563eb', '#ffffff']);
  const question = await howCall(['rounder', 'buttons'], {cwd: repo});
  assert.equal(question.data.kind, 'question');
  assert.deepEqual(question.data.understood, {parts: ['button'], aspects: ['corners']});
  const outside = await refusal(howCall(['card'], {cwd: dir}));
  assert.equal(outside?.code, 'ERR_PROJECT_REQUIRED');
  fs.rmSync(dir, {recursive: true, force: true});
});
