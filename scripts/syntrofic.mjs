#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file The `syntrofic` command: `syntrofic theme editor <command>`, the
 *   Vue port of Astryx 0.7.17's `astryx experimental theme editor`.
 * @input argv: `theme editor new|set|show|undo|how|compile|check|sync|preview`
 *   and `theme editor preview add|list|remove`, with each command's options
 *   and the global `--json`, `--help`, `--detail <level>` and `--dense`.
 * @output The upstream editor's text or JSON envelope, refusals with their
 *   code and suggestions, exit 0 on success and 1 on any refusal
 *   (Astryx 0.7.17 clients/cli/commands/experimental/theme.mjs).
 * @position scripts/ — the root package's `bin`; `set` and `how` load
 *   scripts/theme-editor-set.mjs and scripts/theme-editor-how.mjs.
 */
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {
  ERROR_CODES as E, THEME_EDITOR_PREFIX as EDITOR, THEME_EDITOR_HOW as HOW, ThemeEditorError, changeBlocks, changeFields,
  emit, list, missedLine, problemList, project, quoteCommandArgument, records, record, runEditorCall, section, showBlocks,
  printError, jsonErrorEnvelope, escapeControls,
} from './theme-editor-command.mjs';

const scripts = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'syntrofic';

// The options each command takes: `value` options take one word after
// them; the others are flags. The order is the order help lists them.
const DIAL_FLAGS = ['corners', 'spacing', 'accent', 'neutral', 'success', 'warning', 'danger', 'info', 'vibrancy', 'font', 'headings', 'surfaces', 'buttons', 'type', 'text-size', 'mode'];
const SCOPE = [
  ['on', true, '<where>', 'Where it applies (default: the whole theme): a part (button, card, app-shell-header; how --list parts), a group (inputs, containers, checks, menus; how --list groups), or for font a role (body, heading, code)'],
  ['when', true, '<prop:value>', 'Only that variant of the part, such as variant:primary or status:error (how <part> lists them); give it once per prop for several at once (--when variant:ghost --when size:sm, or variant:ghost+size:sm); needs --on'],
  ['state', true, '<state>', 'Only that state of the part: hover, active, focus-visible, disabled, or a state the part lists (selected...); needs --on'],
  ['mode', true, '<mode>', 'light or dark: only that color mode. Colors only; sizes, numbers, fonts and shadows are the same in both modes'],
  ['only', false, '', 'With one member of an always-alike group (inputs, checks), style just that part instead of the whole group'],
];
const PNG = ['png', false, '', 'Also take PNG pictures of the previews (light and dark): preview.png, the sample page, and sheet-overlays.png, each control at rest, hovered, focused and pressed at its top, then every menu, tooltip, popover and list drawn open; it needs a Playwright Chromium'];
const DIAL_HELP = {
  corners: ['<rung>', 'How round corners are: square, small, medium, large, round, pill, or a size like 6px. The same value and check as `set <theme> corners`'],
  spacing: ['<rung>', 'How much room: tight, compact, medium, roomy or spacious. The same value and check as `set <theme> spacing`'],
  accent: ['<color>', 'The brand color; its light and dark shades are generated from it. The same value and check as `set <theme> accent`'],
  neutral: ['<color>', 'The gray of surfaces, text and borders; its shades are generated from it. The same value and check as `set <theme> neutral`'],
  success: ['<color>', 'The success color. The same value and check as `set <theme> success`'],
  warning: ['<color>', 'The warning color. The same value and check as `set <theme> warning`'],
  danger: ['<color>', 'The danger (error) color. The same value and check as `set <theme> danger`'],
  info: ['<color>', 'The info color. The same value and check as `set <theme> info`'],
  vibrancy: ['<0-100>', 'How saturated the generated colors are (50 is the default); needs a color. The same value and check as `set <theme> vibrancy`'],
  font: ['<font>', 'The typeface: a preset, an open font, a family name or a stack. The same value and check as `set <theme> font`'],
  headings: ['<style>', 'Heading weight (light to heavy) or tracking (tight, tighter, normal, wide). The same value and check as `set <theme> headings`'],
  surfaces: ['<style>', 'flat, outlined, raised or glass. The same value and check as `set <theme> surfaces`'],
  buttons: ['<style>', 'solid, outline, soft or caps. The same value and check as `set <theme> buttons`'],
  type: ['<style>', 'compact, standard, editorial or display. The same value and check as `set <theme> type`'],
  'text-size': ['<size>', 'small, medium, large, larger, or a number. The same value and check as `set <theme> text-size`'],
  mode: ['<modes>', 'both, light-only or dark-only. The same value and check as `set <theme> mode`'],
};

const COMMANDS = {
  new: {
    args: ['theme'], usage: '[options] <theme>',
    summary: 'Start a theme in themes/<theme>/, optionally on a built-in theme',
    description: `Makes themes/<theme>/ with <theme>.settings.json (the settings this command owns), the generated <theme>.settings.ts, <theme>.theme.ts (which extends it and is yours), and the built <theme>.css and <theme>.js (build them again with \`${EDITOR} compile themes/<theme>/<theme>.theme.ts\`, which checks the editor settings first), then writes preview.html, the sample app page with the theme. --like builds on a built-in theme (neutral, stone, matcha, y2k, gothic, chocolate, butter); without it, or with --like none, the theme starts from Syntrofic defaults. Any \`set\` dial except base (that is --like) can be a flag too: the same names, values and checks as \`set\`, all applied in the one build. Every build also writes the theme's app copy, src/themes/<theme>/.`,
    options: [['like', true, '<theme>', 'A built-in theme to build on: neutral, stone, matcha, y2k, gothic, chocolate, or butter; or none, for Syntrofic defaults (the same as leaving it out)'], PNG,
      ...DIAL_FLAGS.map(d => [d, true, ...DIAL_HELP[d]])],
    examples: [['Start on a built-in theme', `${EDITOR} new brand --like neutral`], ['Start from Syntrofic defaults', `${EDITOR} new brand`],
      ['Start with settings, in one build', `${EDITOR} new brand --like neutral --accent "#7c3aed" --font inter --corners round --vibrancy 60`]],
  },
  set: {
    args: ['theme', 'thing', 'value...'], usage: '[options] <theme> <thing> [value...]', tokens: true,
    summary: 'Change one thing in a theme: checked against what the components read, built, previewed',
    description: 'Changes one dial, design token or part property of a theme, checked first against what the components really read; a change that cannot take effect is refused and nothing is written. Every accepted change saves an undo step, builds the theme and its app copy again, and writes preview.html.',
    options: [...SCOPE, PNG],
    examples: [['A big move with a dial', `${EDITOR} set brand corners pill`], ['The brand color', `${EDITOR} set brand accent "#7c3aed"`]],
  },
  show: {
    args: ['theme'], usage: '[options] <theme>',
    summary: 'Every setting, key values, problems the theme caused, and the theme-building page with every component',
    description: 'Lists every setting with where it applies and its source (dial, token or property), the resolved value of key tokens in each mode, the contrast problems the theme has, and the generated color files. Writes two self-contained HTML files: preview.html (the sample app page) and sheet.html (the theme-building page: every component grouped, each variant side by side, overlays open). A build that does not match the settings is made again first. --section limits the sheet to one section.',
    options: [['section', true, '<name>', 'Only one section of the sheet: actions, inputs, selection, navigation, feedback, data, containers, overlays, or pages'], PNG],
    examples: [['Everything', `${EDITOR} show brand`], ['With pictures', `${EDITOR} show brand --png`]],
  },
  undo: {
    args: ['theme', 'thing?', 'which?'], usage: '[options] <theme> [thing] [which]', tokens: true,
    summary: 'Step back one change, or remove one setting; the result says what applies instead',
    description: 'With only the theme, it steps back one change: the settings, the generated settings module and the build go back to how they were before the last change (your <theme>.theme.ts is not touched), and the preview is rewritten. With a thing, it removes that one setting, named the way it was set (the same --on, --when, --state, --mode and --only). `undo <theme> base` and `undo <theme> mode` go back to the base and mode the theme was made with. The history keeps the last 80 steps (in <theme>.history.json).',
    options: [...SCOPE, PNG],
    examples: [['Step back', `${EDITOR} undo brand`], ['Remove a whole-theme dial', `${EDITOR} undo brand corners`], ['Remove a part setting', `${EDITOR} undo brand background --on app-shell-header`]],
  },
  how: {
    args: ['subject...?'], usage: '[options] [subject...]', tokens: true,
    summary: 'Look up a part, group, setting or aspect; answer a question in plain words; read a picture\'s colors; or list what you can set',
    description: 'Answers what a part, group, setting or aspect does, how the colors are made, plain-words questions (with exact commands), a picture\'s colors, and lists of what you can set.',
    options: [['list', false, '', 'List what a change can name: dials, tokens, properties, parts, groups, states'], ['theme', true, '<name>', 'The theme the suggested commands are for'], ['at', true, '<points...>', 'With a PNG picture: the exact color and alpha at pixel points x,y']],
    examples: [['A part', `${HOW} banner`], ['A question', `${HOW} "bold white text in the header"`]],
  },
  compile: {
    args: ['theme'], usage: '[options] <theme|themes/<theme>/<theme>.theme.ts>',
    summary: 'Build a theme and its app copy again from its settings and its own source',
    description: 'Builds themes/<theme>/<theme>.css and <theme>.js again from <theme>.settings.json and <theme>.theme.ts, checking the editor settings first, and writes the app copy in src/themes/<theme>/. --check verifies the committed outputs without writing.',
    options: [['check', false, '', 'Verify the outputs match the settings and source without writing; exit 1 when stale']],
    examples: [['Build again after a hand edit', `${EDITOR} compile themes/brand/brand.theme.ts`]],
  },
  check: {
    args: ['theme'], usage: '[options] <theme>',
    summary: 'Report whether a theme\'s build and app copy match its settings, writing nothing',
    description: 'Compiles the theme from its settings and source in memory and reports each output that differs; exit 1 when one does.',
    options: [],
    examples: [['In CI', `${EDITOR} check brand`]],
  },
  sync: {
    args: ['theme'], usage: '[options] <theme>',
    summary: 'Copy a built theme into src/themes/<theme>/, and register it in the app\'s theme module',
    description: 'Copies themes/<theme>/ into the app copy in src/themes/<theme>/. --compile builds it first, --from-settings from its settings; --register adds it to syntrofic-themes.ts and --default makes it the default.',
    options: [['compile', false, '', 'Build the theme first'], ['from-settings', false, '', 'Build from <theme>.settings.json (with --compile or --check)'], ['register', false, '', 'Add the theme to the app\'s theme module'], ['default', false, '', 'Make it the default theme (with --register)'], ['check', false, '', 'Only report what differs']],
    examples: [['Use the theme in the app', `${EDITOR} sync brand --register`]],
  },
  preview: {
    args: ['theme'], usage: '[options] <theme> | add|list|remove',
    summary: 'Open a theme\'s preview, or manage the Playground preview pages (add, list, remove)',
    description: 'Serves the sample page of a theme on a local server, or with --static writes preview.html, --sheet the theme-building page and --png pictures. `preview add`, `preview list` and `preview remove` manage the pages of the Playground route #/theme-preview.',
    options: [['source', false, '', 'Load the Vue theme source instead of the build'], ['mode', true, '<mode>', 'light, dark or system'], ['port', true, '<port>', 'The local port'], ['static', false, '', 'Write preview.html'], ['png', false, '', 'Also take pictures'], ['sheet', false, '', 'Write sheet.html'], ['section', true, '<name>', 'One section of the sheet']],
    examples: [['Look at it', `${EDITOR} preview brand`], ['Add its pages to the Playground', `${EDITOR} preview add --theme brand`]],
  },
};
const SUBCOMMANDS = ['new', 'set', 'show', 'undo', 'how', 'compile', 'check', 'sync', 'preview'];

const EDITOR_DESCRIPTION = `[experimental] A type-safe compiler for themes. A theme lives in themes/<theme>/: <theme>.settings.json holds the checked settings and is owned by this command; <theme>.settings.ts is generated from it on every change; <theme>.theme.ts extends it, is written once and is yours to edit; <theme>.css and <theme>.js are built from it; build them again with \`${EDITOR} compile themes/<theme>/<theme>.theme.ts\`, which checks the editor's settings first. Every build also writes the theme's app copy, src/themes/<theme>/: a standard local Vue theme, never edited by hand, so \`${EDITOR} sync <theme> --register\` puts the theme into the app. Every change is CHECKED against what the components really read and against the token's type; a change that cannot take effect is refused, nothing is written, and the error leads with the command that works. Commands on one theme run one after the other, through a lock in node_modules/.cache/astryx-theme/ of the project. \`how\` answers everything else.`;

function levenshtein(a, b) {
  const d = Array.from({length: a.length + 1}, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[a.length][b.length];
}

const wrap = (text, indent, width = 120) => {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (line && (indent.length + line.length + 1 + w.length) > width) {
      lines.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  return lines.join(`\n${indent}`);
};

function commandHelp(name) {
  const c = COMMANDS[name];
  const flags = [...c.options.map(([flag, value, arg]) => `--${flag}${value ? ` ${arg}` : ''}`), '-h, --help'];
  const width = Math.max(...flags.map(f => f.length)) + 2;
  const descriptions = [...c.options.map(o => o[3]), 'display help for command'];
  return [
    `Usage: ${EDITOR} ${name} ${c.usage}`,
    '',
    `[experimental] ${c.description}`,
    '',
    'Options:',
    ...flags.map((f, i) => `  ${f.padEnd(width)}${wrap(descriptions[i], ' '.repeat(width + 2))}`),
    '',
    'Examples:',
    ...c.examples.flatMap(([label, line]) => [`  # ${label}`, `  ${line}`]),
  ].join('\n');
}

function editorHelp() {
  const rows = SUBCOMMANDS.map(n => [`${n} [options] ${COMMANDS[n].usage.replace('[options] ', '')}`, COMMANDS[n].summary]);
  const width = Math.max(...rows.map(([r]) => r.length)) + 2;
  return [
    'Start here:',
    '  # Start a theme', `  ${EDITOR} new brand --like neutral`,
    '  # Round everything', `  ${EDITOR} set brand corners pill`,
    '  # Ask how', `  ${HOW} "white text in the banner"`,
    '',
    `Usage: ${EDITOR} [options] [command]`,
    '',
    wrap(EDITOR_DESCRIPTION, ''),
    '',
    'Options:',
    `  ${'-h, --help'.padEnd(width)}display help for command`,
    '',
    'Commands:',
    ...rows.map(([r, s]) => `  ${r.padEnd(width)}[experimental] ${s}`),
    '',
    'Exit codes:',
    '  0  help is shown or a subcommand succeeds',
    '  1  an unknown subcommand, a refused change, or a subcommand failure',
    '',
    'Examples:',
    '  # Start a theme', `  ${EDITOR} new brand --like neutral`,
    '  # Round everything', `  ${EDITOR} set brand corners pill`,
    '  # Ask how', `  ${HOW} "white text in the banner"`,
    '  # See it all', `  ${EDITOR} show brand`,
  ].join('\n');
}

const rootHelp = () => [
  `Usage: ${ROOT} [command]`,
  '',
  'The Syntrofic command line.',
  '',
  'Commands:',
  '  init, upgrade, doctor                  Install, refresh, and verify project guidance',
  '  component, hook, search, docs, template  Read the Vue design-system catalog',
  '  swizzle                                 Copy Vue source for customization',
  `  theme editor   Make and change a theme one checked change at a time (dials, tokens, part styles), with previews`,
  '',
  `Run \`${EDITOR} --help\` for the theme editor.`,
].join('\n');

/**
 * Read a command's words as commander would for its options: values,
 * repeated values, flags, positionals, the words after `--`, and the
 * options it does not take. `--opt=value` is read as `--opt value`.
 */
function readWords(words, options, {tokens = false} = {}) {
  const spec = new Map(options.map(([flag, value]) => [flag, value]));
  const values = {};
  const all = {};
  const positionals = [];
  const unknown = [];
  const flagValues = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w === '--') {
      positionals.push(...words.slice(i + 1));
      break;
    }
    if (/^--[^-]/.test(w) || /^-[a-z]$/i.test(w)) {
      const [flag, inline] = w.includes('=') ? [w.slice(2, w.indexOf('=')), w.slice(w.indexOf('=') + 1)] : [w.replace(/^--?/, ''), undefined];
      if (!spec.has(flag)) {
        if (tokens && w.startsWith('--')) positionals.push(w);
        else unknown.push(w);
        continue;
      }
      if (!spec.get(flag)) {
        if (inline !== undefined) flagValues.push([flag, w]);
        values[flag] = true;
        continue;
      }
      const v = inline !== undefined ? inline : words[++i];
      if (v === undefined) {
        throw new ThemeEditorError(`option '--${flag} ${options.find(o => o[0] === flag)?.[2] ?? '<value>'}' argument missing`, [], E.ERR_MISSING_ARGUMENT);
      }
      (all[flag] ??= []).push(v);
      values[flag] = v;
      continue;
    }
    positionals.push(w);
  }
  return {values, all, positionals, unknown, flagValues};
}

const camelKey = flag => flag.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

/** Print a missing-argument refusal as the editor's parser prints it. */
function missingArgument(command, wants, missing, given, json) {
  const shownWants = wants.map(w => `<${w}>`);
  const message = `${command} takes ${shownWants.join(' ')}, and ${given.length ? `was given ${given.length} (${given.join(' ')}), read as ${shownWants.slice(0, given.length).join(' ')}` : 'was given none'}: <${missing}> is missing.`;
  const cwd = process.cwd();
  let themes = [];
  try {
    themes = fs.readdirSync(path.join(cwd, 'themes')).filter(d => fs.existsSync(path.join(cwd, 'themes', d, `${d}.settings.json`))).sort();
  } catch {
    themes = [];
  }
  const help = {name: `${EDITOR} ${command} --help`, reason: 'what each argument is'};
  let suggestions;
  if (!given.length && wants.length === 1 && wants[0] === 'theme' && command !== 'new' && themes.length === 1) {
    suggestions = [{name: `${EDITOR} ${command} ${themes[0]}`, reason: `do this instead: ${themes[0]} is the theme here`}, help];
  } else if (given.length && wants[0] === 'theme' && command !== 'new' && themes.length === 1 && !given.includes(themes[0])) {
    suggestions = [{name: `${EDITOR} ${command} ${themes[0]} ${given.map(w => quoteCommandArgument(w)).join(' ')}`, reason: `do this instead: ${themes[0]} is the theme here`}, help];
  } else if (command === 'new' && !given.length) {
    let free = 'my-theme';
    for (let n = 2; fs.existsSync(path.join(cwd, 'themes', free)); n++) free = `my-theme-${n}`;
    suggestions = [{name: `${EDITOR} new ${free}`, reason: 'do this instead: a name for the new theme'}, help];
  } else {
    suggestions = [{name: `${EDITOR} ${command} ${COMMANDS[command].usage}`, reason: 'usage'}, help];
  }
  if (json) {
    console.log(JSON.stringify(jsonErrorEnvelope(message, suggestions, E.ERR_MISSING_ARGUMENT), null, 2));
  } else {
    console.error(`Error: ${message}`);
    for (const s of suggestions) console.error(`${s.reason === 'usage' ? 'Usage' : 'Run'}: ${s.name}`);
  }
  process.exitCode = 1;
}

const fail = (message, suggestions = [], code = E.ERR_INVALID_ARGUMENT) => {
  throw new ThemeEditorError(message, suggestions, code);
};

/** A flag given a value (`--png=yes`): refused with the line that gives it alone. */
function refuseFlagValues(command, head, read) {
  const [flag, written] = read.flagValues[0] ?? [];
  if (!flag) return;
  fail(`--${flag} takes no value ("${written}"): give it alone for yes, or leave it out.`, [
    {name: `${head} --${flag}`, reason: 'do this instead'},
    {name: `${EDITOR} ${command} --help`, reason: 'every option it takes'},
  ], E.ERR_INVALID_OPTION);
}

async function runNew(words, global) {
  // The name typed as an option (`--theme=t2`, `--name t2`) is new's first
  // word: `new` reads it as the name it names.
  const nameOption = words.findIndex(w => /^--?(?:theme|name)$/i.test(w));
  if (nameOption >= 0 && words[nameOption + 1] != null && !words.slice(0, nameOption).some(w => !w.startsWith('-'))) {
    const given = words[nameOption + 1];
    const others = words.filter((_, i) => i !== nameOption && i !== nameOption + 1);
    fail(`${words[nameOption]} is no option of new: the theme name is new's first word. Nothing was changed.`,
      [{name: `${EDITOR} new ${quoteCommandArgument(given)}${others.length ? ` ${others.map(w => (w.startsWith('-') ? w : quoteCommandArgument(w))).join(' ')}` : ''}`, reason: 'do this instead'}]);
  }
  words = words.map(w => (/^--?(?:theme|name)=/i.test(w) ? `\u0000${w}` : w));
  const read = readWords(words, COMMANDS.new.options);
  read.positionals = read.positionals.map(w => w.replace(/^\u0000/, ''));
  const o = Object.fromEntries(Object.entries(read.values).map(([k, v]) => [camelKey(k), v]));
  if (read.unknown.length) fail(`unknown option '${read.unknown[0]}'.`, [{name: `${EDITOR} new --help`, reason: 'every option it takes'}], E.ERR_INVALID_OPTION);
  const [name, ...extra] = read.positionals;
  if (name == null) return missingArgument('new', ['theme'], 'theme', [], global.json);
  const {newFlagList, themeEditNew, modeDialValue} = await import('./theme-editor-new.mjs');
  const {dialValueFits} = await import('./theme-editor-settings.mjs');
  const settingsGiven = given => Object.fromEntries(DIAL_FLAGS.filter(d => given[camelKey(d)] != null).map(d => [d, given[camelKey(d)]]));
  const flagLine = given => {
    const parts = newFlagList(given.like == null ? undefined : String(given.like), settingsGiven(given), Boolean(given.png));
    return parts.length ? ` ${parts.join(' ')}` : '';
  };
  refuseFlagValues('new', `${EDITOR} new ${quoteCommandArgument(name)}${flagLine({...o, png: false})}`, read);
  const likes = read.all.like ?? [];
  if (new Set(likes).size > 1) {
    const like = likes.map(l => l.toLowerCase()).find(l => ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'].includes(l));
    fail(`--like was given twice (${likes.join(', ')}); give it once. Nothing was changed.`, [{
      name: `${EDITOR} new ${name}${flagLine({...o, like})}`,
      reason: like ? 'do this instead: the first built-in theme given' : 'do this instead: none of them is a built-in theme',
    }]);
  }
  const settings = {};
  for (const flag of DIAL_FLAGS) {
    const all = read.all[flag] ?? [];
    if (!all.length) continue;
    if (flag === 'headings' && all.length > 1) settings[flag] = all;
    else if (new Set(all).size > 1) {
      const readValues = all.map(v => (dialValueFits(flag, v) ? v : flag === 'mode' ? modeDialValue(v) : null));
      const bothModes = flag === 'mode' && readValues.includes('light-only') && readValues.includes('dark-only');
      const fits = bothModes ? undefined : (readValues.find(Boolean) ?? undefined);
      fail(`--${flag} was given twice (${all.join(', ')}); give it once. Nothing was changed.`, [{
        name: `${EDITOR} new ${name}${flagLine({...o, [camelKey(flag)]: fits})}`,
        reason: bothModes ? 'do this instead: a light and a dark mode together are both modes, the default'
          : fits ? 'do this instead: the first value it takes' : `do this instead: none of them is a value --${flag} takes`,
      }]);
    } else settings[flag] = String(all[0]);
  }
  if (extra.length) {
    const fixed = [name, ...extra].join('-').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    fail(`new takes one theme name; "${extra.join(' ')}" is extra. For a base theme, use --like. Nothing was changed.`,
      [{name: `${EDITOR} new ${quoteCommandArgument(fixed)}${flagLine(o)}`, reason: 'do this instead'}]);
  }
  return runEditorCall(() => themeEditNew(name, {cwd: process.cwd(), like: o.like, png: o.png ?? false, settings}), r => [
    `[ok] made theme "${r.data.theme}"${r.data.like ? ` on top of ${r.data.like}` : ''}`,
    ...missedLine(r.data),
    ...changeFields((({missed: _m, missedParts: _p, missedOn: _o, missedWhere: _w, ...x}) => x)(r.data)),
    `Tip: ${EDITOR} set ${r.data.theme} <thing> <value>, or ${HOW} "<what you want>"`,
    `Look at it after each change (this changes nothing in your app): ${EDITOR} show ${r.data.theme} --png writes themes/${r.data.theme}/preview.png (a sample page), sheet-overlays.png (each control at rest, hovered, focused and pressed at its top, then every menu, tooltip, popover and list, open) and a picture of each family of components the theme sets a part of (sheet-actions.png, the buttons, while it sets none) from real components, and --section <family> --png pictures any other family (actions, inputs, selection, navigation, feedback, data, containers); open the family pictures, preview.png and sheet-overlays.png and check them against the request`,
  ], global);
}

async function runShow(words, global) {
  const read = readWords(words, COMMANDS.show.options);
  if (read.unknown.length) fail(`unknown option '${read.unknown[0]}'.`, [{name: `${EDITOR} show --help`, reason: 'every option it takes'}], E.ERR_INVALID_OPTION);
  const [name, ...extra] = read.positionals;
  if (name == null) return missingArgument('show', ['theme'], 'theme', [], global.json);
  refuseFlagValues('show', `${EDITOR} show ${name}`, read);
  if (extra.length) fail(`show does not take "${extra.join(' ')}".`, [{name: `${EDITOR} show --help`, reason: 'what it takes'}]);
  const {showSections, themeEditShow} = await import('./theme-editor-show.mjs');
  const sections = read.all.section ?? [];
  if (new Set(sections).size > 1) {
    const sec = sections.find(v => showSections().includes(v));
    fail(`--section limits the sheet to one section, and was given ${sections.length} (${sections.join(', ')}); give one, or none for the whole sheet.`,
      [{name: `${EDITOR} show ${name}${sec ? ` --section ${sec}` : ''}`, reason: 'do this instead'}]);
  }
  return runEditorCall(() => themeEditShow(name, {cwd: process.cwd(), png: read.values.png ?? false, section: read.values.section}), r => showBlocks(r.data), global);
}

/** The words after an undo's thing that are a list of settings (`undo t accent, corners`). */
async function runUndo(words, global) {
  const read = readWords(words, COMMANDS.undo.options, {tokens: true});
  const [name, thing, ...rest] = read.positionals;
  if (name == null) return missingArgument('undo', ['theme'], 'theme', [], global.json);
  refuseFlagValues('undo', `${EDITOR} undo ${name}`, read);
  const {themeEditUndo} = await import('./theme-editor-undo.mjs');
  const {loadTheme} = await import('./theme-editor-edit.mjs');
  if (thing != null && thing.startsWith('--')) {
    const {isKnownToken} = await import('./theme-editor-edit.mjs');
    if (!isKnownToken(thing)) {
      try {
        loadTheme(process.cwd(), name);
      } catch (error) {
        return printError(error, {json: global.json});
      }
      fail(`"${thing}" is not a design token. Nothing was changed.`, [{name: `${EDITOR} show ${name}`, reason: 'see what it sets'}], 'ERR_THEME_UNKNOWN_TOKEN');
    }
  }
  const value = rest.length ? rest.join(' ') : undefined;
  const when = (read.all.when ?? []).length > 1 ? read.all.when.join('+') : read.values.when;
  return runEditorCall(() => themeEditUndo(name, {
    cwd: process.cwd(), on: read.values.on, when, state: read.values.state, mode: read.values.mode,
    only: read.values.only ?? false, png: read.values.png ?? false,
    ...(thing == null ? {} : {thing, value}),
  }), r => (r.data.action === 'step'
    ? (() => {
      const {newProblems = [], ...data} = r.data;
      return [
        `[ok] ${data.theme}: undid ${data.undid ?? 'the last change'}${data.refusedBefore ? ` (${data.refusedBefore})` : ''}${newProblems.length ? `, but it made ${newProblems.length} new problem${newProblems.length > 1 ? 's' : ''}:` : ''}`,
        ...(newProblems.length ? problemList(newProblems) : []),
        ...changeFields(data),
      ];
    })()
    : changeBlocks(r)), global);
}

/** Load a command another port owns, or refuse it as not yet available. */
async function ported(command, file, exported) {
  const full = path.join(scripts, file);
  if (!fs.existsSync(full)) {
    fail(`${command} is not yet available in ${EDITOR}: scripts/${file} has not been ported yet. Nothing was changed.`,
      [{name: `${EDITOR} --help`, reason: 'the commands that are available'}], E.ERR_NOT_AVAILABLE);
  }
  const module = await import(pathToFileURL(full).href);
  if (typeof module[exported] !== 'function') {
    fail(`${command} is not yet available in ${EDITOR}: scripts/${file} does not export ${exported}. Nothing was changed.`,
      [{name: `${EDITOR} --help`, reason: 'the commands that are available'}], E.ERR_NOT_AVAILABLE);
  }
  return module;
}

async function runSet(words, global) {
  const read = readWords(words, COMMANDS.set.options, {tokens: true});
  const [name, thing, ...rest] = read.positionals;
  if (name == null) return missingArgument('set', ['theme', 'thing'], 'theme', [], global.json);
  if (thing == null) return missingArgument('set', ['theme', 'thing'], 'thing', [name], global.json);
  const module = await ported('set', 'theme-editor-set.mjs', 'themeEditSet');
  const when = (read.all.when ?? []).length > 1 ? read.all.when.join('+') : read.values.when;
  const options = {cwd: process.cwd(), on: read.values.on, when, state: read.values.state, mode: read.values.mode,
    only: read.values.only ?? false, png: read.values.png ?? false, unknownOptions: read.unknown};
  const render = typeof module.setBlocks === 'function' ? module.setBlocks : changeBlocks;
  return runEditorCall(() => module.themeEditSet(name, thing, rest.length ? rest.join(' ') : undefined, options), render, global);
}

/** The text of a lookup answer (Astryx 0.7.17 lookupBlocks). */
function lookupBlocks(d) {
  const safe = v => (typeof v === 'string' ? v.replace(/\p{Cc}/gu, c => `\\x${(c.charCodeAt(0) + 0x100).toString(16).slice(1)}`) : v);
  const shown = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, safe(v)]));
  const {hint, run: next, results, examples, refused, points, items, ...rest} = shown;
  const commandLines = (cmds, sequence) => (sequence && cmds.length > 1 ? [cmds.join(' && '), 'sequence: run as one line, in this order'] : cmds);
  const refusedLines = refusedList => refusedList.flatMap(r => [`x ${r.command}`, `  not run: ${r.why}`]);
  const blocks = [...(hint ? [String(hint)] : []), ...project(rest)];
  if (Array.isArray(results) && results.length) {
    blocks.push(section('results:'), list(results.map(r => [String(r.text), ...commandLines(r.commands ?? [], r.sequence), ...refusedLines(r.refused ?? [])])));
  }
  if (Array.isArray(examples) && examples.length) blocks.push(section('examples:'), list(commandLines(examples)));
  if (Array.isArray(refused) && refused.length) blocks.push(section('refused:'), list(refused.map(r => refusedLines([r]))));
  if (Array.isArray(points) && points.length) blocks.push(section('points:'), records(points.map(x => ({at: x.at, color: x.color, alpha: x.alpha}))));
  if (Array.isArray(items) && items.length) {
    if (items.some(x => Array.isArray(x.examples))) {
      blocks.push(section('items:'), list(items.map(x => [`${x.name}  ${x.values}`, `help: ${x.help}`, ...commandLines(x.examples)])));
    } else blocks.push(...project({items}).slice(1));
  }
  if (Array.isArray(next) && next.length) blocks.push(`Tip: ${next.map(String).join(', or ')}`);
  return blocks;
}

async function runHow(words, global) {
  const read = readWords(words, COMMANDS.how.options, {tokens: true});
  const module = await ported('how', 'theme-editor-how.mjs', 'themeEditHow');
  const flags = {cwd: process.cwd(), list: read.values.list ?? false, theme: read.values.theme, at: read.all.at ?? []};
  const render = typeof module.howBlocks === 'function' ? module.howBlocks : r => lookupBlocks(r.data);
  // The port's own command-line reading (a --list kind word, a picture and
  // its points) when it has one; else the subject as typed.
  const call = typeof module.howCall === 'function'
    ? () => module.howCall([...read.positionals, ...read.unknown], flags)
    : () => module.themeEditHow(read.positionals.join(' '), {...flags, at: flags.at.join(' ')});
  return runEditorCall(call, render, global);
}

/** A theme named by its slug or by its source path (`themes/brand/brand.theme.ts`). */
const themeOf = word => /^(?:\.\/)?themes\/([a-z][a-z0-9-]*)\/\1\.theme\.ts$/.exec(String(word ?? ''))?.[1] ?? word;

async function runSync(words, global, extraFlags = []) {
  const {main} = await import('./sync-theme-editor.mjs');
  await main([...words, ...extraFlags, ...(global.json ? ['--json'] : [])]);
}

async function runCompile(words, global) {
  const read = readWords(words, COMMANDS.compile.options);
  if (read.unknown.length) fail(`unknown option '${read.unknown[0]}'.`, [{name: `${EDITOR} compile --help`, reason: 'every option it takes'}], E.ERR_INVALID_OPTION);
  const [file, ...extra] = read.positionals;
  if (file == null) return missingArgument('compile', ['theme'], 'theme', [], global.json);
  if (extra.length) fail(`compile does not take "${extra.join(' ')}".`, [{name: `${EDITOR} compile --help`, reason: 'what it takes'}]);
  return runSync([themeOf(file)], global, read.values.check ? ['--check'] : ['--compile', '--from-settings']);
}

async function runCheck(words, global) {
  const read = readWords(words, COMMANDS.check.options);
  if (read.unknown.length) fail(`unknown option '${read.unknown[0]}'.`, [{name: `${EDITOR} check --help`, reason: 'every option it takes'}], E.ERR_INVALID_OPTION);
  const [file] = read.positionals;
  if (file == null) return missingArgument('check', ['theme'], 'theme', [], global.json);
  return runSync([themeOf(file)], global, ['--check']);
}

function runScript(file, args) {
  const result = spawnSync(process.execPath, [path.join(scripts, file), ...args], {stdio: 'inherit'});
  process.exitCode = result.status ?? 1;
}

async function runPreview(words, global) {
  const [first, ...rest] = words;
  if (['add', 'list', 'remove'].includes(first)) return runScript('theme-editor-preview-registry.mjs', [first, ...rest]);
  if (first == null) return missingArgument('preview', ['theme'], 'theme', [], global.json);
  return runScript('theme-editor-preview.mjs', words);
}

const RUN = {new: runNew, set: runSet, show: runShow, undo: runUndo, how: runHow, compile: runCompile, check: runCheck, sync: runSync, preview: runPreview};

/** Read the global options wherever they are: --json, --help, --detail <level>, --dense. */
function globalOptions(words) {
  const global = {json: false, help: false, detail: undefined, dense: false};
  const rest = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w === '--') {
      rest.push(...words.slice(i));
      break;
    }
    if (w === '--json') global.json = true;
    else if (w === '--help' || w === '-h') global.help = true;
    else if (w === '--dense') global.dense = true;
    else if (w === '--detail') global.detail = words[++i];
    else if (w.startsWith('--detail=')) global.detail = w.slice('--detail='.length);
    else rest.push(w);
  }
  return {global, rest};
}

/** The `syntrofic` command. */
export async function cli(argv = process.argv.slice(2)) {
  const {global, rest} = globalOptions(argv);
  const [group, editor, command, ...words] = rest;
  try {
    if (group == null) return console.log(rootHelp());
    if (group === '--version' || group === '-v') {
      const pkg = JSON.parse(fs.readFileSync(path.join(scripts, '..', 'package.json'), 'utf8'));
      return console.log(pkg.version);
    }
    if (group === 'docs' && editor === 'theme') {
      return console.log([
        'Syntrofic themes',
        '',
        `Use ${EDITOR} new <theme> to start a theme, ${EDITOR} set <theme> <thing> <value> to change it,`,
        `and ${EDITOR} how <part|dial|token|aspect> to look up what a theme can set.`,
      ].join('\n'));
    }
    if (group !== 'theme') {
      const {projectCommands, run} = await import('../packages/cli/src/cli.mjs');
      if (projectCommands.includes(group)) {
        const {buildCatalog} = await import('./build-cli-catalog.mjs');
        const loadSwizzle = group === 'swizzle'
          ? (await import('./swizzle/swizzle.mjs')).workspaceSwizzleSource : undefined;
        const code = await run(argv, {loadCatalog: buildCatalog, loadSwizzle});
        if (code) process.exitCode = code;
        return;
      }
      fail(`unknown command '${group}'`, [{name: `${EDITOR} --help`, reason: 'available command'}], 'ERR_UNKNOWN_COMMAND');
    }
    if (editor == null || (editor === 'editor' && command == null)) return console.log(editorHelp());
    if (editor !== 'editor') {
      fail(`unknown subcommand 'theme ${editor}'`, [{name: `${ROOT} theme editor`, reason: 'available subcommand'}], E.ERR_UNKNOWN_SUBCOMMAND);
    }
    if (!Object.hasOwn(RUN, command)) {
      const typed = String(command).toLowerCase();
      const ranked = [...SUBCOMMANDS].sort((a, b) => levenshtein(typed, a) - levenshtein(typed, b) || a.localeCompare(b));
      fail(`unknown subcommand 'theme editor ${escapeControls(command)}'`, ranked.map(n => ({name: `${EDITOR} ${n}`, reason: 'available subcommand'})), E.ERR_UNKNOWN_SUBCOMMAND);
    }
    if (global.help) {
      if (command === 'preview' && ['add', 'list', 'remove'].includes(words[0])) return runScript('theme-editor-preview-registry.mjs', ['--help']);
      return console.log(commandHelp(command));
    }
    await RUN[command](words, global);
  } catch (error) {
    if (!error?.code || !/^ERR_[A-Z_]+$/.test(error.code)) throw error;
    printError(error, {json: global.json});
  }
}

const invokedAs = (() => {
  try {
    return process.argv[1] ? fs.realpathSync(process.argv[1]) : null;
  } catch {
    return null;
  }
})();
if (invokedAs === fs.realpathSync(fileURLToPath(import.meta.url))) {
  await cli();
  // A build loads Vite and esbuild workers; the command ends once its
  // output is written out.
  await Promise.all([process.stdout, process.stderr].map(stream => new Promise(done => stream.write('', done))));
  process.exit(process.exitCode ?? 0);
}
