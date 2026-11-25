// Copyright (c) Meta Platforms, Inc. and affiliates.
// Extracted from Astryx 0.7.17 scripts/release/active-release.mjs.

const RELEASE_TEST_REPAIR_FORBIDDEN_STATEMENT =
  /(?:unbounded changed statement|\b(?:expect|assert)\s*[.(]|\b(?:expect|assert)[A-Z]\w*\s*\(|\.(?:not\.)?to[A-Z]\w*\s*\(|\b(?:skip|fixme|fail|slow)\s*\(|\b(?:test|it|describe)(?:\.[A-Za-z]+)*\.(?:skip|fixme|fail|slow|skipIf|runIf)\b|\b(?:skip|fixme)\s*:\s*true\b|\breturn\b|timeout|retr(?:y|ies)|\b(?:disableRules|disabledRules|excludeRules)\b|\btoMatch(?:Inline)?Snapshot\b)/i;

function changedStatementsFromDiff(diff) {
  const statements = [];
  let oldLines = [];
  let newLines = [];

  const statementData = text => {
    const masked = text.split('');
    const stack = [];
    const pairs = [];
    let quote = null;
    let escaped = false;
    let lineComment = false;
    let blockComment = false;
    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];
      const next = text[index + 1];
      if (lineComment) {
        masked[index] = ' ';
        if (character === '\n') lineComment = false;
        continue;
      }
      if (blockComment) {
        masked[index] = ' ';
        if (character === '*' && next === '/') {
          masked[index + 1] = ' ';
          blockComment = false;
          index += 1;
        }
        continue;
      }
      if (quote) {
        masked[index] = ' ';
        if (escaped) escaped = false;
        else if (character === '\\') escaped = true;
        else if (character === quote) quote = null;
        continue;
      }
      if (character === '/' && next === '/') {
        masked[index] = ' ';
        masked[index + 1] = ' ';
        lineComment = true;
        index += 1;
        continue;
      }
      if (character === '/' && next === '*') {
        masked[index] = ' ';
        masked[index + 1] = ' ';
        blockComment = true;
        index += 1;
        continue;
      }
      if (character === "'" || character === '"' || character === '`') {
        masked[index] = ' ';
        quote = character;
        continue;
      }
      if ('([{'.includes(character)) {
        stack.push({character, index});
        continue;
      }
      if (')]}'.includes(character)) {
        const expected = {')': '(', ']': '[', '}': '{'}[character];
        const opening = stack.at(-1);
        if (opening?.character === expected) {
          stack.pop();
          pairs.push({
            close: index,
            open: opening.index,
            type: opening.character,
          });
        }
      }
    }
    return {masked: masked.join(''), pairs};
  };

  const addChangedStatements = lines => {
    const text = lines.map(line => line.text).join('\n');
    const ranges = [];
    let offset = 0;
    for (const line of lines) {
      ranges.push({end: offset + line.text.length, start: offset});
      offset += line.text.length + 1;
    }
    const {masked, pairs} = statementData(text);
    for (let index = 0; index < lines.length; index += 1) {
      if (!lines[index].changed) continue;
      const range = ranges[index];
      const enclosingCall = pairs
        .filter(
          pair =>
            pair.type === '(' &&
            pair.open <= range.start &&
            pair.close >= range.end,
        )
        .sort((a, b) => a.close - a.open - (b.close - b.open))[0];
      const changedCode = masked.slice(range.start, range.end).trim();
      if (!changedCode) {
        if (
          /@(?:vitest-environment|jest-environment|ts-check|ts-nocheck)|(?:eslint|prettier)-(?:disable|enable)/i.test(
            lines[index].text,
          )
        ) {
          statements.push('<unbounded changed statement>');
        }
        continue;
      }
      if (!enclosingCall) {
        if (!changedCode.includes(';')) {
          statements.push('<unbounded changed statement>');
          continue;
        }
        for (const statement of changedCode.split(';')) {
          if (statement.trim()) statements.push(`${statement.trim()};`);
        }
        continue;
      }
      const previousSemicolon = masked.lastIndexOf(';', enclosingCall.open - 1);
      if (previousSemicolon === -1) {
        statements.push('<unbounded changed statement>');
        continue;
      }
      const start = previousSemicolon + 1;
      const semicolon = masked.indexOf(';', enclosingCall.close);
      if (semicolon === -1) {
        statements.push('<unbounded changed statement>');
        continue;
      }
      statements.push(text.slice(start, semicolon + 1).trim());
    }
  };
  const flush = () => {
    addChangedStatements(oldLines);
    addChangedStatements(newLines);
    oldLines = [];
    newLines = [];
  };

  for (const line of diff.split('\n')) {
    if (line.startsWith('@@')) {
      flush();
      continue;
    }
    if (/^(?:diff --git |index |--- |\+\+\+ )/.test(line)) continue;
    const marker = line[0];
    const text = line.slice(1);
    if (marker === ' ') {
      oldLines.push({changed: false, text});
      newLines.push({changed: false, text});
    } else if (marker === '-') {
      oldLines.push({changed: true, text});
    } else if (marker === '+') {
      newLines.push({changed: true, text});
    }
  }
  flush();
  return [...new Set(statements)];
}

export function protectedTestStatements(diff) {
  return changedStatementsFromDiff(diff).filter(statement =>
    RELEASE_TEST_REPAIR_FORBIDDEN_STATEMENT.test(statement),
  );
}
