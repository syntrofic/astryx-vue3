#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Generator: the saved-settings reader oracle. Every case is a settings
// object as a person may have saved it; the pinned Astryx 0.7.17 CLI reads
// it with readAsMeant (readEntryWords: topFieldNames, the lifted check,
// readTypedEntries, the per-entry words, readMeaninglessOnly; then
// readFields) in a probe project with every built-in base installed. The
// artifact records the object as read and the notes, in order, and what a
// second reading of that object still reads differently (`again`).
//
// The cases are hand-picked forms (field names, typed entries, swapped
// pairs, scope words, dial spellings, headings halves, only, sources,
// top-level fields) plus generated combinations of entry-field spellings,
// scope words and dial values over dial, token and property rows.
//
// Usage: node scripts/theme-editor-oracle-reader.mjs
// Output: scripts/theme-editor-preview/oracle-reader.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {loadOracleModules, makeOracleProject, oracleCommit, oracleVersion, repositoryRoot} from './theme-editor-oracle-harness.mjs';

const out = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-reader.generated.json');
const bases = ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'];

/** The cases, each `{id, category, input}`; ids are unique and stable. */
export function readerCases() {
  const cases = [];
  const seen = new Set();
  const add = (category, input, id = null) => {
    const key = id ?? `${category}:${JSON.stringify(input)}`;
    if (seen.has(key)) return;
    seen.add(key);
    cases.push({id: key, category, input});
  };
  const one = (category, row, top = {}) => add(category, {mode: 'both', ...top, settings: [row]});
  const many = (category, rows, top = {}) => add(category, {mode: 'both', ...top, settings: rows});

  // Top-level fields: other letters, twins, the base word, unread fields.
  add('top', {Mode: 'dark-only', settings: []});
  add('top', {MODE: 'light-only', Settings: [{thing: 'corners', value: 'pill', source: 'dial'}]});
  add('top', {mode: 'both', Mode: 'light-only', settings: []});
  add('top', {mode: 'both', settings: [{thing: 'corners', value: 'pill', source: 'dial'}], Settings: [{thing: 'spacing', value: 'roomy', source: 'dial'}]});
  add('top', {mode: 'both', settings: [{thing: 'corners', value: 'pill', source: 'dial'}], Settings: [{thing: 'corners', value: 'round', source: 'dial'}, {thing: 'spacing', value: 'roomy'}]});
  add('top', {mode: 'both', settings: [{thing: 'corners', value: 'pill'}], SETTINGS: 'nope'});
  add('top', {mode: 'both', base: 'neutral', settings: []});
  add('top', {mode: 'both', BASE: 'Stone', settings: []});
  add('top', {mode: 'both', like: 'neutral', base: 'stone', settings: []});
  add('top', {mode: 'both', Like: 'matcha', settings: []});
  add('top', {mode: 'both', theme: 'x', settings: []});
  add('top', {mode: 'both', modes: 'dark', settings: []});
  add('top', {mode: 'both', setting: [], settings: []});
  add('top', {mode: 'both', lifed: [], settings: []});
  add('top', {mode: 'both', Name: 'brand', settings: []});
  add('top', {mode: 'both', name: 'brand', palette: {seed: 1}, settings: []});
  add('top', {mode: 'both', ' settings ': [{thing: 'corners', value: 'pill'}]});
  add('top', {mode: 'both', Palette: {}, Lifted: ['a'], settings: []});
  // Top-level mode words.
  for (const mode of ['Dark', 'night', 'day', 'drak', 'darkk', 'Light Only', 'light_only', 'dark mode', 'mode dark',
    'bothh', 'dark-onyl', 'Both', ' both ', 'BOTH', '', 'nope', 'light-only', 5, null, true]) {
    add('top-mode', {mode, settings: []});
  }
  add('top-mode', {settings: []});
  // Top-level base words.
  for (const like of ['none', 'None', ' NONE ', 'neutral', 'Neutral', '@astryxdesign/theme-neutral', 'theme-stone',
    'neutralTheme', 'neutral-theme', 'neutral theme', 'nuetral', 'matcah', 'foo', 'y2k', 'Y2K', './node_modules/@astryxdesign/theme-butter',
    'gothic/', 5, null, '']) {
    add('top-like', {mode: 'both', like, settings: []});
  }
  // The lifted field.
  for (const lifted of ['text', ['a', 'b'], ['a', 5], {}, null, [], 0]) {
    add('lifted', {mode: 'both', lifted, settings: []});
  }

  // Entry field names: other letters, flag spellings, twins.
  one('fields', {Thing: 'corners', value: 'pill'});
  one('fields', {THING: 'corners', VALUE: 'Pill', SOURCE: 'Dial'});
  one('fields', {thing: 'corners', value: '0.5rem', Value: 'pill'});
  one('fields', {Thing: 'corners', value: '0.5rem', Value: 'pill'});
  one('fields', {thing: 'opacity', value: '0.5', '--on': 'card'});
  one('fields', {thing: 'opacity', value: '0.5', on: 'card', '--on': 'dialog'});
  one('fields', {thing: 'opacity', value: '0.5', '--On': 'card', '-on': 'dialog'});
  one('fields', {thing: 'opacity', value: '0.5', on: 'card', '\u2014state': 'hover'});
  one('fields', {thing: 'opacity', value: '0.5', ' on ': 'card'});
  one('fields', {setting: 'accent', value: 'red'});
  one('fields', {Setting: 'accent', value: 'red'});
  one('fields', {thing: 'accent', setting: 'red', value: 'blue'});
  one('fields', {setting: 'accent', thing: 'neutral', value: '#777'});
  one('fields', {setting: 'accent'});
  one('fields', {setting: 5, value: 'red'});
  one('fields', {thing: 'opacity', value: '0.5', on: 'card', part: 'dialog'});
  one('fields', {thing: 'opacity', value: '0.5', on: 'card', modes: 'dark'});
  one('fields', {thing: 'opacity', value: '0.5', on: 'card', parts: ['card'], masked: 'x', note: 'said'});
  one('fields', {thing: 'opacity', value: '0.5', on: 'card', sate: 'hover', wen: 'size:sm'});
  one('fields', {thing: 'opacity', value: '0.5', on: 'card', Parts: ['card']});
  one('fields', {value: '0.5', on: 'card', part: 'x'});
  one('fields', {thing: 5, value: '1'});
  one('fields', {Thing: 'corners', Value: 'pill', thing: 'spacing'});

  // Entries saved in a typed form.
  for (const typed of ['corners pill', 'corners: pill', 'corners=pill', 'text-size 18px', 'Text-Size: 20PX', '--color-accent: #ff0000;',
    '--color-accent #ff0000', 'accent', '   ', 'opacity 0.5', 'font Inter, sans-serif', 'font: "Open Sans", serif;', 'corners: pill; spacing: roomy',
    'var(--color-accent) red', 'textSize large', '{"corners": "pill"}', 'corners  pill  more', '\u2014color-accent: red']) {
    one('typed-string', typed);
  }
  for (const typed of [{corners: 'pill'}, {'text size': '18px'}, {textSize: 'Large'}, {value: 'pill'}, {on: 'card'}, {'--color-accent': '#fff'},
    {opacity: '0.5'}, {corners: 5}, {corners: true}, {corners: ''}, {'var(--color-accent)': 'red'}, {Corners: 'Pill'}, {'corners:': 'pill'},
    {font: 'Inter,'}, {accent: '"#e11d48"'}, {'"accent"': '"#e11d48"'}, {mode: 'dark'}, {spacing: 'roomy;'}]) {
    one('typed-object', typed);
  }
  for (const odd of [5, null, [], ['corners', 'pill'], true]) one('typed-odd', odd);

  // Saved the other way round.
  one('swapped', {thing: 'red', value: 'accent'});
  one('swapped', {thing: '#fff', value: '--color-accent'});
  one('swapped', {thing: 'red', value: 'accent', source: 'token'});
  one('swapped', {thing: 'red', value: 'accent', source: 'dial'});
  one('swapped', {thing: 'red', value: 'color', on: 'card'});
  one('swapped', {thing: 'pill', value: 'corners'});
  one('swapped', {thing: 'pill', value: 'Corners'});
  one('swapped', {thing: '18', value: 'text size'});
  one('swapped', {thing: 'red', value: 'blue'});
  one('swapped', {thing: 'red', value: 'var(--color-accent)'});
  one('swapped', {thing: 'corners', value: 'accent'});

  // Names in other forms: dials, properties, tokens.
  for (const thing of ['Text Size', 'textSize', 'text_size', 'TEXT-SIZE', 'Corners', 'CORNERS', 'text\u2013size', 'Headings']) {
    one('dial-name', {thing, value: 'large'});
  }
  many('dial-name', [{thing: 'text-size', value: 'large', source: 'dial'}, {thing: 'Text Size', value: 'small'}]);
  many('dial-name', [{thing: 'corners', value: 'pill', source: 'dial'}, {thing: 'Corners', value: 'round'}]);
  many('dial-name', [{thing: 'corners', value: 'pill', source: 'dial'}, {thing: 'Corners', value: 'bogus'}]);
  many('dial-name', [{thing: 'corners', value: 'pill', source: 'dial'}, {thing: 'corners: round', value: 'x'}]);
  one('dial-name', {thing: 'corners: pill', value: 'pill'});
  one('dial-name', {thing: 'Text Size', value: 'large', on: 'card'});
  one('dial-name', {thing: 'Text Size', value: 'large', source: 'token'});
  for (const thing of ['Background-Color', 'background color', 'backgroundColor', 'BACKGROUND_COLOR', 'Border Radius', 'font_size', 'Colour', 'Opacity', 'border--radius']) {
    one('property-name', {thing, value: 'red', on: 'card'});
  }
  one('property-name', {thing: 'backgroundColor', value: 'red'});
  one('property-name', {thing: 'backgroundColor', value: 'red', on: 'card', source: 'token'});
  many('property-name', [{thing: 'background-color', value: 'red', on: 'card', source: 'property'}, {thing: 'Background-Color', value: 'blue', on: 'card'}]);
  many('property-name', [{thing: 'background-color', value: 'red', on: 'card', source: 'property'}, {thing: 'Background-Color', value: 'blue', on: 'dialog'}]);
  many('property-name', [{thing: 'background-color', value: 'red', on: 'card', source: 'property'}, {thing: 'Background-Color', value: 'blue;', on: 'card'}]);
  for (const thing of ['--Color-Accent', '--COLOR-ACCENT', 'var(--color-accent)', 'var( --color-accent )', '\u2014color-accent', '\u2013-color-accent', 'VAR(--Color-Accent)']) {
    one('token-name', {thing, value: '#123456'});
  }
  many('token-name', [{thing: '--color-accent', value: '#111111', source: 'token'}, {thing: '--Color-Accent', value: '#222222'}]);
  many('token-name', [{thing: '--color-accent', value: '#111111', source: 'token'}, {thing: '--Color-Accent', value: '#222222', on: 'card'}]);
  many('token-name', [{thing: '--color-accent', value: '#111111', source: 'token'}, {thing: 'var(--color-accent)', value: '#222222'}]);
  many('token-name', [{thing: '--color-accent', value: '#111111', source: 'token'}, {thing: '--Color-Accent', value: 'red; }'}]);
  one('token-name', {thing: '--Color-Accent', value: '#123456', source: 'property'});

  // Scope words: mode, state, on, only, source.
  for (const mode of ['both', '', 'Both', ' both ', 'Dark', 'night', 'day', 'drak', 'dark-only', 'Dark Mode', 'mode light', 'LIGHT', 'nighttime', 'darkk', 5, null, 'light', 'dark']) {
    one('entry-mode', {thing: '--color-accent', value: '#123456', source: 'token', mode});
  }
  many('entry-mode', [{thing: '--color-accent', value: '#111111', source: 'token'}, {thing: '--color-accent', value: '#222222', source: 'token', mode: 'both'}]);
  many('entry-mode', [{thing: '--color-accent', value: '#111111', source: 'token', mode: 'dark'}, {thing: '--color-accent', value: '#222222', source: 'token', mode: 'both'}]);
  one('entry-mode', {thing: 'corners', value: 'pill', source: 'dial', mode: 'night'});
  for (const state of [':Hover', 'HOVER', ' hover ', 'focusVisible', 'focus_visible', 'focus visible', 'Focus-Visible', '::hover', 'Selected + Hover',
    'selected + hover', 'isPressed', 'is pressed', 'IsPressed', 'checked+Disabled', 'hover', 'hover focus-visible', 'Hover:Focus', 'aria-pressed', 5]) {
    one('entry-state', {thing: 'opacity', value: '0.5', source: 'property', on: 'toggle-button', state});
  }
  for (const on of ['Card', ' card', 'CARD', ['card'], ['card', 'dialog'], ['Card'], 'Step-Label', 'step label', '', '  ', 5, {}, 'inputs', 'Inputs']) {
    one('entry-on', {thing: 'opacity', value: '0.5', source: 'property', on});
  }
  for (const only of ['true', 'yes', 'Y', 'on', '1', 1, 'false', 'no', 'off', '0', 0, 'ture', 'flase', 'maybe', false, true, null]) {
    one('entry-only', {thing: 'opacity', value: '0.5', source: 'property', on: 'text-input', only});
  }
  for (const on of ['card', 'text-input', 'inputs', 'checkbox-indicator', 'checks', 'dialog', 'button']) {
    one('only-place', {thing: 'opacity', value: '0.5', source: 'property', on, only: true});
  }
  one('only-place', {thing: 'opacity', value: '0.5', source: 'property', on: 'card', only: true, state: 'hover', mode: 'dark'});
  one('only-place', {thing: 'opacity', value: '0.5', source: 'property', on: 'card', only: true, when: 'size:sm', state: 'hover'});
  one('only-place', {thing: 'opacity', value: '0.5', source: 'property', on: 'card', only: 'yes', state: 'Hover'});
  one('only-place', {thing: 'opacity', value: '0.5', source: 'property', on: 'Card', only: true});
  one('only-place', {thing: 'opacity', value: '0.5', on: 'card', only: true});
  many('only-shadow', [{thing: 'opacity', value: '0.5', source: 'property', on: 'card', only: true}, {thing: 'opacity', value: '0.7', source: 'property', on: 'card'}]);
  many('only-shadow', [{thing: 'opacity', value: '0.7', source: 'property', on: 'card'}, {thing: 'opacity', value: '0.5', source: 'property', on: 'card', only: true}]);
  many('only-shadow', [{thing: 'opacity', value: '0.5', source: 'property', on: 'card', only: true, mode: 'dark', state: 'hover'},
    {thing: 'opacity', value: '0.7', source: 'property', on: 'card', mode: 'dark', state: 'hover'}]);
  many('only-shadow', [{thing: 'opacity', value: '0.5', source: 'property', on: 'card', only: true}, {thing: 'opacity', value: '0.6', source: 'property', on: 'card', only: true},
    {thing: 'opacity', value: '0.7', source: 'property', on: 'card'}]);
  many('only-shadow', [{thing: 'opacity', value: '0.5', source: 'property', on: 'text-input', only: true}, {thing: 'opacity', value: '0.7', source: 'property', on: 'text-input'}]);
  for (const source of ['Dial', 'TOKEN', ' property ', 'bogus', '', null, 5, 'dial', 'Property']) {
    one('entry-source', {thing: 'corners', value: 'pill', source});
    one('entry-source', {thing: 'opacity', value: '0.5', on: 'card', source});
  }
  one('entry-source', {thing: '--color-accent', value: 'red'});
  one('entry-source', {thing: 'opacity', value: '0.5'});
  one('entry-source', {thing: 'opacity', value: '0.5', on: 'card'});

  // Dial values.
  const dialValues = {
    corners: ['Pill', '0.5rem', '8PX', '1000px', '2em', '1.25rem', '-1px', '6px', '6 px', 'Round More', 'square', '.5rem', '1e1px', 'huge'],
    'text-size': ['18px', '20PX', ' 16 px', '+17px', '.5px', 'Large', 'MORE', '18', '18pt', 'larger'],
    spacing: ['Roomy', 'COMPACT', 'roomy more', 'tight'],
    font: ['Poppins', 'GEIST', 'Inter,', 'Inter, sans-serif', 'Open Sans', 'system', ' Mono '],
    headings: ['Bold', 'TIGHT', 'semibold', 'wide'],
    surfaces: ['Glass', 'raised'], buttons: ['Outline', 'caps'], type: ['Editorial'], vibrancy: ['More', '50%', '0.5', '70'],
    base: ['Neutral', 'Y2K', 'none'], mode: ['Dark-Only', 'both'], accent: ['Red', '#FFF'],
  };
  for (const [thing, values] of Object.entries(dialValues)) for (const value of values) {
    one('dial-value', {thing, value});
    one('dial-value', {thing, value, source: 'Dial'});
  }
  one('dial-value', {thing: 'corners', value: '0.5rem', source: 'token'});
  one('dial-value', {thing: 'corners', value: 8});
  one('dial-value', {thing: 'corners', value: '0.5rem', on: 'card'});
  one('dial-value', {thing: 'text-size', value: '18px', on: 'card'});

  // Headings halves.
  for (const [value, axis] of [['tight', undefined], ['tight', 'weight'], ['bold', 'tracking'], ['bold', undefined], ['tight', 'tracking'],
    ['Tight', undefined], ['bold', 'other'], ['normal', undefined], ['medium', 'tracking'], ['wide', 'Weight']]) {
    one('headings', {thing: 'headings', value, ...(axis !== undefined ? {axis} : {}), source: 'dial'});
  }
  one('headings', {thing: 'Headings', value: 'TIGHT'});

  // Combinations: entry-field spellings x scope words x rows.
  const rows = [
    {thing: 'corners', value: 'Pill'},
    {thing: '--Color-Accent', value: '#123456', mode: 'Night'},
    {thing: 'Background Color', value: 'red', on: 'Card', state: ':Hover'},
    {thing: 'opacity', value: '0.5', on: 'text-input', only: 'yes', state: 'focusVisible'},
    {thing: 'opacity', value: '0.5', on: 'Card', only: 'true', mode: 'dark'},
    {thing: 'text size', value: '18px'},
    {thing: 'headings', value: 'tight'},
  ];
  const spellings = [
    key => key,
    key => key[0].toUpperCase() + key.slice(1),
    key => key.toUpperCase(),
    key => `--${key}`,
  ];
  for (const [r, row] of rows.entries()) {
    for (const [s, spell] of spellings.entries()) {
      one('combo-fields', Object.fromEntries(Object.entries(row).map(([key, value]) => [spell(key), value])));
      // A twin of the value field in the other spelling.
      one('combo-twin', {...Object.fromEntries(Object.entries(row).map(([key, value]) => [spell(key), value])), ...(s ? {value: 'other'} : {Value: 'other'})});
    }
    for (const source of [undefined, 'Property', 'dial', 'TOKEN']) {
      one('combo-source', {...row, ...(source === undefined ? {} : {source})});
    }
    if (r < 5) {
      for (const mode of ['night', 'day', 'drak', 'both']) one('combo-mode', {...row, mode});
    }
  }
  const scopeRows = [];
  for (const on of ['card', 'Card', 'text-input']) for (const state of [undefined, ':Hover', 'focusVisible']) {
    for (const mode of [undefined, 'Dark', 'both']) for (const only of [undefined, true, 'no']) {
      const row = {thing: 'opacity', value: '0.5', on};
      if (state !== undefined) row.state = state;
      if (mode !== undefined) row.mode = mode;
      if (only !== undefined) row.only = only;
      scopeRows.push(row);
    }
  }
  for (const row of scopeRows) one('combo-scope', row);

  // Twins in other letters beside a held setting: renamed only when the
  // twin's value is one that setting takes (twinInLetters, valueProblem).
  const held = [
    [{thing: 'accent', value: '#123456', source: 'dial'}, {thing: 'Accent', value: '#654321', source: 'dial'}],
    [{thing: 'accent', value: '#123456', source: 'dial'}, {thing: 'Accent', value: 'rgb(0 0 0 / 0.5)', source: 'dial'}],
    [{thing: 'accent', value: '#123456', source: 'dial'}, {thing: 'Accent', value: 'canvas', source: 'dial'}],
    [{thing: 'vibrancy', value: '50', source: 'dial'}, {thing: 'Vibrancy', value: '60', source: 'dial'}],
    [{thing: 'accent', value: '#123456', source: 'dial'}, {thing: 'vibrancy', value: '50', source: 'dial'}, {thing: 'Vibrancy', value: '60', source: 'dial'}],
    [{thing: 'headings', value: 'bold', source: 'dial'}, {thing: 'Headings', value: 'tight', source: 'dial', axis: 'weight'}],
    [{thing: 'headings', value: 'bold', source: 'dial'}, {thing: 'Headings', value: 'bold', source: 'dial', axis: 'other'}],
    [{thing: 'headings', value: 'bold', source: 'dial'}, {thing: 'Headings', value: 'semibold'}],
    [{thing: 'text-size', value: '18', source: 'dial'}, {thing: 'Text-Size', value: '40', source: 'dial'}],
    [{thing: 'text-size', value: '18', source: 'dial'}, {thing: 'Text-Size', value: '20', source: 'dial'}],
    [{thing: 'corners', value: 'pill', source: 'dial'}, {thing: 'Corners', value: 'more', source: 'dial'}],
    [{thing: 'corners', value: 'pill', source: 'dial'}, {thing: 'Corners', value: '6px', source: 'dial', axis: 'weight'}],
    [{thing: 'font', value: 'inter', source: 'dial'}, {thing: 'Font', value: "O'Reilly Sans", source: 'dial'}],
    [{thing: '--spacing-4', value: '4px', source: 'token'}, {thing: '--Spacing-4', value: '8px', source: 'token', mode: 'dark'}],
    [{thing: '--color-accent', value: 'red', source: 'token'}, {thing: '--Color-Accent', value: 'var(--color-accent)', source: 'token'}],
    [{thing: '--color-accent', value: 'red', source: 'token'}, {thing: '--Color-Accent', value: 'blue', source: 'token', mode: 'dark'}],
    [{thing: 'color', value: 'red', on: 'card', source: 'property'}, {thing: 'Color', value: 'blue', on: 'card', state: 'Not A State'}],
    [{thing: 'color', value: 'red', on: 'card', source: 'property'}, {thing: 'Color', value: 'blue', on: 'card', when: 'bad when'}],
    [{thing: 'color', value: 'red', on: 'card', source: 'property', state: 'hover'}, {thing: 'Color', value: 'blue', on: 'card', state: 'hover'}],
    [{thing: 'mode', value: 'both', source: 'dial'}, {thing: 'Mode', value: 'dark-only', source: 'dial'}],
    [{thing: 'base', value: 'none', source: 'dial'}, {thing: 'Base', value: 'y2k', source: 'dial'}],
  ];
  for (const rows of held) many('held-twin', rows);

  // Deterministic sample of the product of row kinds and every word axis.
  const kinds = [
    {thing: 'corners', value: 'Pill'},
    {thing: 'Text Size', value: '18px'},
    {thing: 'headings', value: 'Tight'},
    {thing: 'font', value: 'Poppins'},
    {thing: '--Color-Accent', value: '#123456'},
    {thing: 'var(--color-accent)', value: 'red'},
    {thing: 'Background Color', value: 'red', on: 'card'},
    {thing: 'opacity', value: '0.5', on: 'text-input'},
    {thing: 'red', value: 'accent'},
    {thing: 'red', value: 'color', on: 'card'},
  ];
  const axes = {
    spell: [key => key, key => key.toUpperCase(), key => `--${key}`, key => key[0].toUpperCase() + key.slice(1)],
    mode: [undefined, 'night', 'Dark', 'both', '', 'drak', 'mode light'],
    state: [undefined, ':Hover', 'focusVisible', 'Selected + Hover', 'isPressed', 'HOVER'],
    on: [undefined, 'Card', ['card'], ' text-input ', 'inputs', 'CHECKBOX-INDICATOR'],
    only: [undefined, true, 'yes', 'off', 0, 'ture'],
    source: [undefined, 'Dial', 'token', 'PROPERTY', '', 'bogus'],
    axis: [undefined, 'tracking', 'weight'],
    twin: [false, true],
  };
  let seed = 0x5eed;
  const next = n => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed % n;
  };
  for (let i = 0; i < 700; i++) {
    const kind = kinds[next(kinds.length)];
    const pick = name => axes[name][next(axes[name].length)];
    const spell = pick('spell');
    const row = {...kind};
    for (const name of ['mode', 'state', 'on', 'only', 'source', 'axis']) {
      const value = pick(name);
      if (value !== undefined) row[name] = value;
    }
    const spelled = Object.fromEntries(Object.entries(row).map(([key, value]) => [spell(key), value]));
    if (pick('twin')) spelled[spell('value') === 'value' ? 'Value' : 'value'] = 'twin';
    one('sample', spelled);
  }
  // Two-row samples: the second row read against the first.
  for (let i = 0; i < 120; i++) {
    const a = {...kinds[next(kinds.length)], source: ['dial', 'token', 'property'][next(3)]};
    const b = {...kinds[next(kinds.length)]};
    if (next(2)) b.mode = axes.mode[next(axes.mode.length)] ?? 'both';
    if (next(2)) b.only = axes.only[next(axes.only.length)] ?? true;
    if (next(2) && typeof b.on === 'string') a.on = b.on;
    many('sample-pair', next(2) ? [a, b] : [b, a]);
  }

  // Local adaptations, recorded with the oracle reading so the replay pins
  // exactly how the Vue reader differs: this editor's light-dark pair
  // reading (set-path, no `set` command here), the local package names of
  // the built-in bases, and an app-registered editor theme as a base.
  one('local-adaptation', {thing: 'background-color', value: 'red, blue', on: 'card', source: 'property'});
  one('local-adaptation', {thing: 'color', value: 'light: red; dark: blue', on: 'card'});
  add('local-adaptation', {mode: 'both', like: '@syntrofic/theme-stone', settings: []});
  add('local-adaptation', {mode: 'both', like: 'brand', settings: []});
  return cases;
}

async function main() {
  const modules = await loadOracleModules();
  const cwd = makeOracleProject({bases});
  const S = modules.settings;
  const cases = readerCases();
  const results = [];
  for (const entry of cases) {
    const data = structuredClone(entry.input);
    let notes;
    try {
      notes = S.readAsMeant(data, cwd);
    } catch (error) {
      results.push({...entry, error: String(error?.message ?? error).split('\n')[0]});
      continue;
    }
    const read = JSON.parse(JSON.stringify(data));
    // The reading read once more, as the next change reads the file this
    // one saved: what the fixed reader still reads differently.
    const twice = structuredClone(read);
    const againNotes = S.readAsMeant(twice, cwd);
    const again = JSON.stringify(twice) === JSON.stringify(read) ? {notes: againNotes} : {read: JSON.parse(JSON.stringify(twice)), notes: againNotes};
    results.push({...entry, read, notes, again});
  }
  fs.rmSync(cwd, {recursive: true, force: true});
  const artifact = {
    meta: {
      schema: 'oracle-reader-v1',
      oracle: oracleVersion,
      commit: oracleCommit,
      reader: 'api/theme-edit/_settings.mjs readAsMeant (no slug)',
      generator: 'scripts/theme-editor-oracle-reader.mjs',
      bases,
      cases: results.length,
      categories: Object.fromEntries([...new Set(results.map(item => item.category))]
        .map(category => [category, results.filter(item => item.category === category).length])),
    },
    cases: results,
  };
  // One case per line, so a regenerated artifact diffs case by case.
  fs.writeFileSync(out, `{"meta":${JSON.stringify(artifact.meta)},"cases":[\n${results.map(item => JSON.stringify(item)).join(',\n')}\n]}\n`);
  console.log(`${results.length} cases -> ${path.relative(repositoryRoot, out)}`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
