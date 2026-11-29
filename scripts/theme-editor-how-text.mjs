// Copyright (c) Meta Platforms, Inc. and affiliates.
// The text `syntrofic theme editor how` prints: a port of the @astryxdesign/cli
// 0.7.17 CLI's text of a how answer (clients/cli/commands/experimental/
// theme.mjs lookupBlocks and print), over the editor's shared text
// projection and block formatters (scripts/theme-editor-command.mjs project,
// section, list, records, text: the fixed CLI's formatters/index.mjs).
// `howBlocks(response)` is what the editor's runner prints, one block at
// a time; `howText(response)` the whole text as the fixed CLI writes it to
// stdout, without the final newline. --json prints the response itself.
import {list, notCheckedLine, project, records, section, text} from './theme-editor-command.mjs';
import {syntroficWords} from './theme-editor-how-settings.mjs';

/** @param {unknown} b */
const isBlock = b => b != null && typeof b === 'object' && typeof b.toString === 'function';

/**
 * The text of a lookup answer: the answer data, lists one item per line.
 * @param {any} d
 */
function lookupBlocks(d) {
  // Echoed user text never drives the terminal: control characters print
  // as escapes.
  const safe = (/** @type {unknown} */ v) =>
    typeof v === 'string'
      ? v.replace(
          /\p{Cc}/gu,
          c => `\\x${(c.charCodeAt(0) + 0x100).toString(16).slice(1)}`,
        )
      : v;
  /** @type {Record<string, unknown>} */
  const shown = {};
  for (const [k, v] of Object.entries(d)) shown[k] = safe(v);
  const {
    hint,
    run: next,
    results,
    examples,
    refused,
    points,
    items,
    ...rest
  } = /** @type {any} */ (shown);
  // Commands print one to a line and are never wrapped, so a line pasted
  // into a shell runs exactly one whole command; a sequence is one line.
  /** @param {string[]} cmds @param {boolean} [sequence] */
  const commandLines = (cmds, sequence) =>
    sequence && cmds.length > 1
      ? [cmds.join(' && '), 'sequence: run as one line, in this order']
      : cmds;
  /** @param {Array<{command: string, why: string}>} refusedList */
  const refusedLines = refusedList =>
    refusedList.flatMap(r => [`x ${r.command}`, `  not run: ${r.why}`]);
  /** @type {Array<string | import('../../formatters/index.mjs').Block>} */
  const blocks = [...(hint ? [String(hint)] : []), ...project(rest)];
  if (Array.isArray(results) && results.length)
    blocks.push(
      section('results:'),
      list(
        results.map((/** @type {any} */ r) => [
          String(r.text),
          ...commandLines(r.commands ?? [], r.sequence),
          ...refusedLines(r.refused ?? []),
        ]),
      ),
    );
  if (Array.isArray(examples) && examples.length)
    blocks.push(section('examples:'), list(commandLines(examples)));
  if (Array.isArray(refused) && refused.length)
    blocks.push(
      section('refused:'),
      list(refused.map((/** @type {any} */ r) => refusedLines([r]))),
    );
  if (Array.isArray(points) && points.length)
    blocks.push(
      section('points:'),
      records(
        points.map((/** @type {any} */ x) => ({
          at: x.at,
          color: x.color,
          alpha: x.alpha,
        })),
      ),
    );
  if (Array.isArray(items) && items.length) {
    if (items.some((/** @type {any} */ x) => Array.isArray(x.examples)))
      blocks.push(
        section('items:'),
        list(
          items.map((/** @type {any} */ x) => [
            `${x.name}  ${x.values}`,
            `help: ${x.help}`,
            ...commandLines(x.examples),
          ]),
        ),
      );
    else blocks.push(...project({items}).slice(1));
  }
  if (Array.isArray(next) && next.length)
    blocks.push(`Tip: ${next.map(String).join(', or ')}`);
  return blocks;
}

/**
 * The blocks of a how answer, as the editor's runner prints them (each
 * block's text, a blank line between them): the fixed CLI's lookupBlocks.
 * @param {{type: string, data: any}} response
 */
export const howBlocks = response => lookupBlocks(response.data).map(b => syntroficWords(String(b)));

/**
 * The text the fixed CLI prints for a how answer: each block as its text,
 * a blank line between them, every command in it as this CLI runs it.
 * @param {{type: string, data: any}} response
 * @returns {string}
 */
export function howText(response) {
  const lines = [...notCheckedLine(response), ...lookupBlocks(response.data)];
  return lines
    .map(b => text(syntroficWords(String(b))))
    .filter(isBlock)
    .map(b => b.toString())
    .filter(x => x.length > 0)
    .join("\n\n");
}
