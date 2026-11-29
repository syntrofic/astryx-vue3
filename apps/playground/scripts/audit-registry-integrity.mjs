#!/usr/bin/env node
/**
 * @file audit-registry-integrity.mjs
 * @input sandboxTemplateAuditBlocks.generated.json, portedTemplates.ts, catalog.generated.json,
 *        SandboxPage.vue, motionLabNavigation.ts and the Vue files they reference
 * @output machine-readable (--json) or human-readable registry-integrity report
 * @position hard proof that registry entries do not silently fall through to external links or directories
 *
 * 用法：
 *   node apps/playground/scripts/audit-registry-integrity.mjs
 *   node apps/playground/scripts/audit-registry-integrity.mjs --json
 *
 * 默认在任一缺失、重复、glob 未覆盖、源码不可读或本地依赖不可解析时以退出码 1 失败。
 */

import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {basename, dirname, extname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const playgroundRoot = resolve(scriptDir, '..');
const repoRoot = resolve(playgroundRoot, '../..');

const paths = {
  sandboxDir: join(playgroundRoot, 'src/website/pages/sandbox'),
  blocksJson: join(playgroundRoot, 'src/website/pages/sandbox/sandboxTemplateAuditBlocks.generated.json'),
  sandboxBlocksTs: join(playgroundRoot, 'src/website/pages/sandbox/sandboxBlocks.ts'),
  catalogJson: join(playgroundRoot, 'src/website/pages/sandbox/catalog.generated.json'),
  sandboxPageVue: join(playgroundRoot, 'src/website/pages/sandbox/SandboxPage.vue'),
  motionNavigationTs: join(playgroundRoot, 'src/website/pages/sandbox/motionLab/motionLabNavigation.ts'),
  motionSectionsTs: join(playgroundRoot, 'src/website/pages/sandbox/motionLabSections.ts'),
  dataDir: join(playgroundRoot, 'src/website/data'),
  portedTemplatesTs: join(playgroundRoot, 'src/website/data/portedTemplates.ts'),
  templatesTs: join(playgroundRoot, 'src/website/data/templates.ts'),
  templatesRoot: join(playgroundRoot, 'src/templates'),
  publicRoot: join(playgroundRoot, 'public'),
};

const DEFAULT_EXPECTED = {
  blocks: 730,
  portedTemplates: 58,
  officialTemplates: 58,
  catalogEntries: 42,
  motionLabTotal: 15,
  motionLabSubpages: 14,
};

function printHelp() {
  console.log(`Usage: node apps/playground/scripts/audit-registry-integrity.mjs [options]

Options:
  --json                         Emit the complete machine-readable JSON report.
  --compact                      With --json, emit one-line JSON.
  --no-proofs                    Omit per-entry proof arrays from JSON.
  --expected-blocks=N            Override expected sandbox block count (default 730).
  --expected-ported-templates=N  Override expected ported template count (default 58).
  --expected-catalog-entries=N   Override expected catalog entry count (default 42).
  --expected-motion-lab-total=N  Override expected Motion Lab total routes (default 15).
  --help                         Show this help.

Exit code is 0 only when every hard check passes.`);
}

function integerOption(argv, name, fallback) {
  const prefix = `--${name}=`;
  const found = argv.find(arg => arg.startsWith(prefix));
  if (!found) return fallback;
  const value = Number.parseInt(found.slice(prefix.length), 10);
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Invalid ${prefix} value; expected a non-negative integer`);
  }
  return value;
}

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  printHelp();
  process.exit(0);
}

const options = {
  json: argv.includes('--json'),
  compact: argv.includes('--compact'),
  includeProofs: !argv.includes('--no-proofs'),
  expected: {
    blocks: integerOption(argv, 'expected-blocks', DEFAULT_EXPECTED.blocks),
    portedTemplates: integerOption(argv, 'expected-ported-templates', DEFAULT_EXPECTED.portedTemplates),
    officialTemplates: DEFAULT_EXPECTED.officialTemplates,
    catalogEntries: integerOption(argv, 'expected-catalog-entries', DEFAULT_EXPECTED.catalogEntries),
    motionLabTotal: integerOption(argv, 'expected-motion-lab-total', DEFAULT_EXPECTED.motionLabTotal),
    motionLabSubpages: DEFAULT_EXPECTED.motionLabSubpages,
  },
};

function slash(value) {
  return value.split(sep).join('/');
}

function repoPath(absPath) {
  return slash(relative(repoRoot, absPath));
}

function playgroundPath(absPath) {
  return slash(relative(playgroundRoot, absPath));
}

function displayPath(absPath) {
  const rel = repoPath(absPath);
  return rel.startsWith('..') ? absPath : rel;
}

function sha256Text(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

const directoryEntriesCache = new Map();
function directoryEntries(dir) {
  const key = resolve(dir);
  if (directoryEntriesCache.has(key)) return directoryEntriesCache.get(key);
  let entries = null;
  try {
    entries = new Set(readdirSync(key));
  } catch {
    entries = null;
  }
  directoryEntriesCache.set(key, entries);
  return entries;
}

/** existsSync alone is case-insensitive on macOS; this check keeps Linux/CI path case honest. */
function existsCaseSensitive(absPath) {
  const target = resolve(absPath);
  if (!existsSync(target)) return false;
  let current = target;
  while (true) {
    const parent = dirname(current);
    if (parent === current) return true;
    const entries = directoryEntries(parent);
    if (!entries || !entries.has(basename(current))) return false;
    current = parent;
  }
}

function statFileCaseSensitive(absPath) {
  if (!existsCaseSensitive(absPath)) return null;
  try {
    const stat = statSync(absPath);
    return stat.isFile() ? stat : null;
  } catch {
    return null;
  }
}

function statAnyCaseSensitive(absPath) {
  if (!existsCaseSensitive(absPath)) return null;
  try {
    return statSync(absPath);
  } catch {
    return null;
  }
}

function readTextCaseSensitive(absPath) {
  if (!statFileCaseSensitive(absPath)) return null;
  try {
    return readFileSync(absPath, 'utf8');
  } catch {
    return null;
  }
}

function fileSnapshot(absPath) {
  const stat = statFileCaseSensitive(absPath);
  if (!stat) return {exists: false, path: displayPath(absPath)};
  const text = readTextCaseSensitive(absPath);
  if (text == null) return {exists: true, readable: false, path: displayPath(absPath), bytes: stat.size};
  return {
    exists: true,
    readable: true,
    path: displayPath(absPath),
    bytes: stat.size,
    sha256: sha256Text(text),
    nonEmpty: text.trim().length > 0,
    hasVueBlock: /<\s*(?:script|template)(?:\s|>)/i.test(text),
  };
}

const report = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  root: repoRoot,
  playground: playgroundRoot,
  expected: options.expected,
  ok: true,
  summary: {},
  checks: [],
  failures: [],
  warnings: [],
  proofs: {},
};

function addCheck(section, id, passed, message, details = undefined) {
  const check = {id: `${section}.${id}`, status: passed ? 'pass' : 'fail', message};
  if (details !== undefined) check.details = details;
  report.checks.push(check);
  if (!passed) report.failures.push({id: check.id, message, details});
  return passed;
}

function addWarning(section, id, message, details = undefined) {
  const warning = {id: `${section}.${id}`, message};
  if (details !== undefined) warning.details = details;
  report.warnings.push(warning);
}

function readJsonFile(absPath, section) {
  try {
    return JSON.parse(readFileSync(absPath, 'utf8'));
  } catch (error) {
    addCheck(section, 'json-readable', false, `Cannot read or parse ${displayPath(absPath)}`, String(error));
    return null;
  }
}

function isObject(value) {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

function isSafePathSegment(value) {
  return typeof value === 'string' && value.length > 0 && value !== '.' && value !== '..' &&
    !/[/\\\0]/.test(value);
}

function uniqueValues(values) {
  const seen = new Set();
  const duplicates = [];
  for (const value of values) {
    if (seen.has(value)) duplicates.push(value);
    seen.add(value);
  }
  return {uniqueCount: seen.size, duplicates: [...new Set(duplicates)]};
}

function escapeRegExp(char) {
  return char.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
}

function simpleGlobToRegExp(pattern) {
  let source = '';
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (char === '*') {
      if (pattern[index + 1] === '*') {
        source += '.*';
        index += 1;
      } else {
        source += '[^/]*';
      }
    } else {
      source += escapeRegExp(char);
    }
  }
  return new RegExp(`^${source}$`);
}

function matchesSimpleGlob(pattern, value) {
  if (typeof pattern !== 'string') return false;
  if (!/^[./\w-]+$/.test(pattern.replace(/[*]/g, ''))) {
    // The registry only uses literal segments plus *, but do not silently treat an unexpected glob as proof.
    return false;
  }
  return simpleGlobToRegExp(pattern).test(value);
}

function unwrapExpression(expression) {
  let current = expression;
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current) ||
    ts.isNonNullExpression(current) ||
    current.kind === ts.SyntaxKind.TypeAssertion
  ) {
    current = current.expression;
  }
  return current;
}

function stringLiteralValue(node) {
  return node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : undefined;
}

function propertyNameText(name) {
  if (!name) return undefined;
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
  return undefined;
}

function parseTypeScript(text, fileName, scriptKind = ts.ScriptKind.TS) {
  return ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, scriptKind);
}

function diagnosticRecords(sourceFile) {
  return (sourceFile.parseDiagnostics ?? []).map(diagnostic => {
    const position = diagnostic.file && diagnostic.start != null
      ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start)
      : null;
    return {
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, ' '),
      line: position ? position.line + 1 : undefined,
      column: position ? position.character + 1 : undefined,
    };
  });
}

function extractVueScriptBlocks(text) {
  const blocks = [];
  const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = pattern.exec(text)) != null) {
    const before = text.slice(0, match.index);
    blocks.push({
      attrs: match[1] ?? '',
      content: match[2] ?? '',
      line: before.split('\n').length,
    });
  }
  return blocks;
}

function scriptKindFor(fileName, attrs = '') {
  const lang = /\blang\s*=\s*['"]([^'"]+)['"]/i.exec(attrs)?.[1]?.toLowerCase();
  const extension = extname(fileName).toLowerCase();
  const effective = lang || extension.slice(1);
  if (effective === 'tsx') return ts.ScriptKind.TSX;
  if (effective === 'jsx') return ts.ScriptKind.JSX;
  if (effective === 'js' || effective === 'mjs' || effective === 'cjs') return ts.ScriptKind.JS;
  return ts.ScriptKind.TS;
}

function collectTopLevelVariables(sourceFile) {
  const variables = new Map();
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name)) continue;
      variables.set(declaration.name.text, declaration.initializer ?? null);
    }
  }
  return variables;
}

function findObjectLiteralVariable(sourceFile, name) {
  const variables = collectTopLevelVariables(sourceFile);
  const initializer = variables.get(name);
  if (!initializer) return null;
  const unwrapped = unwrapExpression(initializer);
  return ts.isObjectLiteralExpression(unwrapped) ? unwrapped : null;
}

function objectLiteralEntries(objectLiteral) {
  const entries = [];
  const unsupported = [];
  for (const property of objectLiteral.properties) {
    if (ts.isPropertyAssignment(property)) {
      entries.push({key: propertyNameText(property.name), expression: property.initializer, node: property, kind: 'assignment'});
    } else if (ts.isShorthandPropertyAssignment(property)) {
      entries.push({key: property.name.text, expression: property.name, node: property, kind: 'shorthand'});
    } else {
      unsupported.push(ts.SyntaxKind[property.kind]);
    }
  }
  return {entries, unsupported};
}

function extractImportMetaGlobs(text, fileName) {
  const sourceFile = parseTypeScript(text, fileName, ts.ScriptKind.TS);
  const diagnostics = diagnosticRecords(sourceFile);
  const globs = new Map();
  const duplicates = [];
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const initializer = unwrapExpression(node.initializer);
      if (ts.isCallExpression(initializer) && initializer.expression.getText(sourceFile) === 'import.meta.glob') {
        const name = node.name.text;
        if (globs.has(name)) duplicates.push(name);
        const pattern = stringLiteralValue(initializer.arguments[0]);
        const optionsNode = initializer.arguments[1] ? unwrapExpression(initializer.arguments[1]) : null;
        const options = {};
        if (optionsNode && ts.isObjectLiteralExpression(optionsNode)) {
          for (const property of optionsNode.properties) {
            if (!ts.isPropertyAssignment(property)) continue;
            const key = propertyNameText(property.name);
            if (key) options[key] = stringLiteralValue(unwrapExpression(property.initializer)) ?? true;
          }
        }
        globs.set(name, {pattern, options});
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return {globs, duplicates, diagnostics};
}

function auditGlobPair(section, text, fileName, expectedPattern) {
  const extracted = extractImportMetaGlobs(text, fileName);
  addCheck(section, 'glob-syntax', extracted.diagnostics.length === 0,
    extracted.diagnostics.length === 0
      ? `${basename(fileName)} parses cleanly while reading import.meta.glob declarations`
      : `${basename(fileName)} has TypeScript syntax errors while reading import.meta.glob declarations`,
    extracted.diagnostics);
  addCheck(section, 'glob-duplicate-declarations', extracted.duplicates.length === 0,
    extracted.duplicates.length === 0
      ? 'component/source import.meta.glob declarations are unique'
      : `duplicate import.meta.glob variable declarations: ${extracted.duplicates.join(', ')}`);

  const components = extracted.globs.get('components');
  const sources = extracted.globs.get('sources');
  addCheck(section, 'glob-declarations', Boolean(components && sources),
    components && sources
      ? 'both components and sources import.meta.glob declarations are present'
      : 'missing components or sources import.meta.glob declaration');
  if (!components || !sources) return {components, sources, pattern: expectedPattern};

  addCheck(section, 'glob-pattern-components', components.pattern === expectedPattern,
    `components glob pattern is ${components.pattern ?? 'missing'} (expected ${expectedPattern})`);
  addCheck(section, 'glob-pattern-sources', sources.pattern === expectedPattern,
    `sources glob pattern is ${sources.pattern ?? 'missing'} (expected ${expectedPattern})`);
  addCheck(section, 'glob-component-import-default', components.options.import === 'default' && components.options.query == null,
    'components glob imports the default component export without a raw-query override', components.options);
  addCheck(section, 'glob-source-raw-default', sources.options.import === 'default' && sources.options.query === '?raw',
    'sources glob imports the raw file default export', sources.options);
  return {components, sources, pattern: components.pattern === sources.pattern ? components.pattern : expectedPattern};
}

function dynamicImportSpecifier(expression) {
  const unwrapped = unwrapExpression(expression);
  if (!ts.isCallExpression(unwrapped)) return undefined;
  if (unwrapped.expression.kind !== ts.SyntaxKind.ImportKeyword) return undefined;
  return stringLiteralValue(unwrapped.arguments[0]);
}

function importFromArrowFunction(arrow) {
  if (!ts.isArrowFunction(arrow)) return undefined;
  if (ts.isBlock(arrow.body)) {
    for (const statement of arrow.body.statements) {
      if (ts.isReturnStatement(statement) && statement.expression) {
        return dynamicImportSpecifier(statement.expression);
      }
    }
    return undefined;
  }
  return dynamicImportSpecifier(arrow.body);
}

function resolveComponentImportExpression(expression, variables, seen = new Set()) {
  const unwrapped = unwrapExpression(expression);
  if (ts.isIdentifier(unwrapped)) {
    if (seen.has(unwrapped.text)) return null;
    const initializer = variables.get(unwrapped.text);
    if (!initializer) return null;
    seen.add(unwrapped.text);
    return resolveComponentImportExpression(initializer, variables, seen);
  }
  if (ts.isCallExpression(unwrapped) && ts.isIdentifier(unwrapped.expression) && unwrapped.expression.text === 'defineAsyncComponent') {
    const first = unwrapped.arguments[0];
    const specifier = first ? importFromArrowFunction(unwrapExpression(first)) : undefined;
    return specifier ? {specifier} : null;
  }
  const direct = dynamicImportSpecifier(unwrapped);
  return direct ? {specifier: direct} : null;
}

function parseScriptContainer(absPath) {
  const text = readTextCaseSensitive(absPath);
  if (text == null) return {text: null, parts: [], readError: true};
  if (absPath.endsWith('.vue')) {
    return {
      text,
      parts: extractVueScriptBlocks(text).map(block => ({
        ...block,
        sourceFile: parseTypeScript(block.content, `${absPath}#script`, scriptKindFor(absPath, block.attrs)),
      })),
      readError: false,
    };
  }
  const kind = scriptKindFor(absPath);
  return {
    text,
    parts: [{attrs: '', content: text, line: 1, sourceFile: parseTypeScript(text, absPath, kind)}],
    readError: false,
  };
}

const MODULE_EXTENSIONS = [
  '.ts', '.tsx', '.vue', '.js', '.jsx', '.mjs', '.cjs', '.json', '.css',
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.avif', '.woff', '.woff2',
  '.mp3', '.mp4', '.webm', '.wav',
];
const SCANNABLE_EXTENSIONS = new Set(['.vue', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);

function stripModuleQuery(specifier) {
  return specifier.split(/[?#]/, 1)[0];
}

function isRelativeSpecifier(specifier) {
  return specifier === '.' || specifier === '..' || specifier.startsWith('./') || specifier.startsWith('../');
}

function candidateModulePaths(base, specifier) {
  const candidates = new Set([base]);
  // Import specifiers such as './palettes.generated' are extensionless TypeScript
  // module references even though path.extname() reports '.generated'. Only a
  // known module/asset suffix suppresses extension completion.
  const moduleExtension = MODULE_EXTENSIONS.find(extension => specifier.endsWith(extension));
  if (!moduleExtension) {
    for (const candidateExtension of MODULE_EXTENSIONS) candidates.add(base + candidateExtension);
  }
  if (moduleExtension === '.js') {
    candidates.add(base.replace(/\.js$/, '.ts'));
    candidates.add(base.replace(/\.js$/, '.tsx'));
    candidates.add(base.replace(/\.js$/, '.vue'));
  } else if (moduleExtension === '.jsx') {
    candidates.add(base.replace(/\.jsx$/, '.tsx'));
  } else if (moduleExtension === '.mjs') {
    candidates.add(base.replace(/\.mjs$/, '.mts'));
  } else if (moduleExtension === '.cjs') {
    candidates.add(base.replace(/\.cjs$/, '.cts'));
  }
  return [...candidates];
}

function resolveRelativeModule(importerFile, rawSpecifier) {
  const specifier = stripModuleQuery(rawSpecifier);
  if (!isRelativeSpecifier(specifier)) return {external: true, specifier: rawSpecifier};
  const base = resolve(dirname(importerFile), specifier);
  const directStat = statAnyCaseSensitive(base);
  if (directStat?.isFile()) return {resolved: base, specifier: rawSpecifier};
  if (directStat?.isDirectory()) {
    for (const extension of MODULE_EXTENSIONS) {
      const indexFile = join(base, `index${extension}`);
      if (statFileCaseSensitive(indexFile)) return {resolved: indexFile, specifier: rawSpecifier};
    }
  }
  for (const candidate of candidateModulePaths(base, specifier)) {
    if (statFileCaseSensitive(candidate)) return {resolved: candidate, specifier: rawSpecifier};
  }
  return {missing: true, importer: importerFile, specifier: rawSpecifier};
}

const moduleScanCache = new Map();
function collectModuleSpecifiers(sourceFile) {
  const specifiers = [];
  const nonLiteral = [];
  function add(node, kind) {
    const specifier = stringLiteralValue(node);
    if (specifier) specifiers.push({specifier, kind});
    else if (node) nonLiteral.push({kind, expression: node.getText(sourceFile).slice(0, 160)});
  }
  function visit(node) {
    if (ts.isImportDeclaration(node)) {
      add(node.moduleSpecifier, 'static-import');
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      add(node.moduleSpecifier, 're-export');
    } else if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) add(node.arguments[0], 'dynamic-import');
      if (ts.isIdentifier(node.expression) && node.expression.text === 'require') add(node.arguments[0], 'require');
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return {specifiers, nonLiteral};
}

function scanModule(absPath) {
  const normalized = resolve(absPath);
  if (moduleScanCache.has(normalized)) return moduleScanCache.get(normalized);
  const record = {file: normalized, specifiers: [], nonLiteral: [], diagnostics: [], readError: false, scanned: false};
  moduleScanCache.set(normalized, record);
  const extension = extname(normalized).toLowerCase();
  if (!SCANNABLE_EXTENSIONS.has(extension)) return record;
  const container = parseScriptContainer(normalized);
  if (container.readError) {
    record.readError = true;
    return record;
  }
  record.scanned = true;
  for (const part of container.parts) {
    for (const diagnostic of diagnosticRecords(part.sourceFile)) {
      record.diagnostics.push({...diagnostic, file: displayPath(normalized)});
    }
    const collected = collectModuleSpecifiers(part.sourceFile);
    record.specifiers.push(...collected.specifiers);
    record.nonLiteral.push(...collected.nonLiteral.map(item => ({...item, file: displayPath(normalized)})));
  }
  return record;
}

function scanLocalDependencyClosure(rootFiles) {
  const visited = new Set();
  const missing = [];
  const parseErrors = [];
  const unreadable = [];
  const nonLiteral = [];
  function visit(absPath) {
    const normalized = resolve(absPath);
    if (visited.has(normalized)) return;
    visited.add(normalized);
    const scan = scanModule(normalized);
    if (scan.readError) unreadable.push(displayPath(normalized));
    parseErrors.push(...scan.diagnostics);
    nonLiteral.push(...scan.nonLiteral);
    for (const specifier of scan.specifiers) {
      if (!isRelativeSpecifier(stripModuleQuery(specifier.specifier))) continue;
      const resolution = resolveRelativeModule(normalized, specifier.specifier);
      if (resolution.missing) {
        missing.push({
          importer: displayPath(normalized),
          specifier: specifier.specifier,
          kind: specifier.kind,
        });
      } else if (resolution.resolved && SCANNABLE_EXTENSIONS.has(extname(resolution.resolved).toLowerCase())) {
        visit(resolution.resolved);
      }
    }
  }
  for (const file of rootFiles) visit(file);
  return {
    rootCount: rootFiles.length,
    filesScanned: visited.size,
    missing,
    parseErrors,
    unreadable,
    nonLiteral,
  };
}

function addDependencyChecks(section, label, scan) {
  addCheck(section, 'local-dependencies-resolved', scan.missing.length === 0,
    scan.missing.length === 0
      ? `${label}: all relative imports in the ${scan.filesScanned}-file local dependency closure resolve`
      : `${label}: ${scan.missing.length} relative import(s) do not resolve`,
    scan.missing);
  addCheck(section, 'local-dependencies-readable', scan.unreadable.length === 0,
    scan.unreadable.length === 0
      ? `${label}: all scanned local dependency files are readable`
      : `${label}: ${scan.unreadable.length} scanned local dependency file(s) are unreadable`,
    scan.unreadable);
  addCheck(section, 'static-module-specifiers', scan.nonLiteral.length === 0,
    scan.nonLiteral.length === 0
      ? `${label}: every import/export module specifier in the scanned closure is a static string literal`
      : `${label}: ${scan.nonLiteral.length} module specifier(s) are non-literal and cannot be hard-proven statically`,
    scan.nonLiteral);
  addCheck(section, 'script-syntax', scan.parseErrors.length === 0,
    scan.parseErrors.length === 0
      ? `${label}: all scanned Vue/TypeScript script blocks parse as syntax`
      : `${label}: ${scan.parseErrors.length} script syntax error(s) found`,
    scan.parseErrors);
}

function listDirectChildVueFiles(root) {
  const result = [];
  let componentDirs = [];
  try {
    componentDirs = readdirSync(root, {withFileTypes: true}).filter(entry => entry.isDirectory());
  } catch {
    return result;
  }
  for (const dir of componentDirs) {
    const dirPath = join(root, dir.name);
    try {
      for (const entry of readdirSync(dirPath, {withFileTypes: true})) {
        if (entry.isFile() && entry.name.endsWith('.vue')) result.push(join(dirPath, entry.name));
      }
    } catch {
      // Existence of the registry target itself is checked separately.
    }
  }
  return result;
}

function validateBlockSchema(entry, index) {
  const issues = [];
  if (!isObject(entry)) return [`entry ${index} is not an object`];
  for (const key of ['slug', 'name', 'component']) {
    if (typeof entry[key] !== 'string' || entry[key].length === 0) issues.push(`${key} is missing or empty`);
  }
  // The upstream generator intentionally leaves some showcase descriptions empty;
  // the hard requirement is a string field, not marketing copy.
  if (typeof entry.description !== 'string') issues.push('description is missing or not a string');
  for (const key of ['isReady', 'isShowcase']) {
    if (typeof entry[key] !== 'boolean') issues.push(`${key} is not boolean`);
  }
  for (const key of ['aspectRatio', 'scale']) {
    if (typeof entry[key] !== 'number' || !Number.isFinite(entry[key]) || entry[key] <= 0) issues.push(`${key} is not a positive finite number`);
  }
  if (entry.isReady !== true) issues.push('isReady is not true');
  if (!isSafePathSegment(entry.component)) issues.push(`component is not a safe path segment: ${String(entry.component)}`);
  if (!isSafePathSegment(entry.slug)) issues.push(`slug is not a safe path segment: ${String(entry.slug)}`);
  return issues;
}

function auditSandboxBlocks() {
  const section = 'sandboxBlocks';
  const registryText = readTextCaseSensitive(paths.sandboxBlocksTs);
  addCheck(section, 'registry-readable', registryText != null,
    registryText != null ? `${displayPath(paths.sandboxBlocksTs)} is readable` : `${displayPath(paths.sandboxBlocksTs)} is missing or unreadable`);
  const glob = registryText == null
    ? {pattern: './blocks/*/*.vue'}
    : auditGlobPair(section, registryText, paths.sandboxBlocksTs, './blocks/*/*.vue');

  if (registryText != null) {
    const silentSkip = /loadComponent\s*&&\s*loadSource\s*\?/.test(registryText);
    addCheck(section, 'no-silent-loader-skip', !silentSkip,
      silentSkip
        ? 'sandboxBlocks.ts still contains the silent loadComponent && loadSource conditional skip'
        : 'sandboxBlocks.ts does not contain the historical silent loader skip');
    const explicitThrow = /throw\s+new\s+Error\(`Missing sandbox block/.test(registryText) &&
      registryText.includes('requiredSandboxBlockLoader(components[path]') &&
      registryText.includes('requiredSandboxBlockLoader(sources[path]');
    addCheck(section, 'missing-loader-throws', explicitThrow,
      explicitThrow
        ? 'sandboxBlocks.ts resolves both loaders through a helper that throws explicitly when either is absent'
        : 'cannot prove sandboxBlocks.ts resolves both loaders through an explicit Missing sandbox block throw');
    const sharedPath = registryText.includes('const path = `./blocks/${block.component}/${block.slug}.vue`;') &&
      registryText.includes('components[path]') && registryText.includes('sources[path]');
    addCheck(section, 'component-and-source-share-path', sharedPath,
      sharedPath
        ? 'component and raw-source loaders are indexed by the same constructed block path'
        : 'cannot prove component and raw-source loaders share the same constructed block path');
  }

  const data = readJsonFile(paths.blocksJson, section);
  if (!Array.isArray(data)) {
    addCheck(section, 'json-array', false, `${displayPath(paths.blocksJson)} is not a JSON array`);
    return {total: 0, resolved: 0, sourceResolved: 0, proofs: []};
  }
  addCheck(section, 'json-array', true, `${displayPath(paths.blocksJson)} is a JSON array`);
  addCheck(section, 'count', data.length === options.expected.blocks,
    `sandbox block entries: actual ${data.length}, expected ${options.expected.blocks}`);

  const schemaIssues = [];
  const proofs = [];
  const entryFiles = [];
  const missingFiles = [];
  const unreadableFiles = [];
  const emptyFiles = [];
  const nonVueFiles = [];
  const globMisses = [];
  const slugs = [];
  const routePaths = [];

  data.forEach((entry, index) => {
    const issues = validateBlockSchema(entry, index);
    if (issues.length) {
      schemaIssues.push({index, slug: isObject(entry) ? entry.slug : undefined, issues});
      return;
    }
    slugs.push(entry.slug);
    const relativeVue = `blocks/${entry.component}/${entry.slug}.vue`;
    const globKey = `./${relativeVue}`;
    routePaths.push(relativeVue);
    const absPath = resolve(paths.sandboxDir, relativeVue);
    entryFiles.push(absPath);
    const snapshot = fileSnapshot(absPath);
    const inGlob = matchesSimpleGlob(glob.pattern, globKey);
    if (!snapshot.exists) missingFiles.push({slug: entry.slug, path: displayPath(absPath)});
    if (snapshot.exists && !snapshot.readable) unreadableFiles.push({slug: entry.slug, path: displayPath(absPath)});
    if (snapshot.exists && snapshot.readable && !snapshot.nonEmpty) emptyFiles.push({slug: entry.slug, path: displayPath(absPath)});
    if (snapshot.exists && snapshot.readable && !snapshot.hasVueBlock) nonVueFiles.push({slug: entry.slug, path: displayPath(absPath)});
    if (!inGlob) globMisses.push({slug: entry.slug, key: globKey, pattern: glob.pattern});
    const status = snapshot.exists && snapshot.readable && snapshot.nonEmpty && snapshot.hasVueBlock && inGlob ? 'pass' : 'fail';
    proofs.push({
      slug: entry.slug,
      component: entry.component,
      globKey,
      componentLoader: inGlob && snapshot.exists ? 'resolved' : 'missing',
      rawSourceLoader: inGlob && snapshot.exists && snapshot.nonEmpty ? 'resolved' : 'missing',
      file: {...snapshot, text: undefined},
      status,
    });
  });

  const slugUniqueness = uniqueValues(slugs);
  const pathUniqueness = uniqueValues(routePaths);
  addCheck(section, 'schema', schemaIssues.length === 0,
    schemaIssues.length === 0 ? 'every sandbox block entry has the required schema and isReady=true' : `${schemaIssues.length} schema issue group(s)`,
    schemaIssues);
  addCheck(section, 'unique-slugs', slugUniqueness.duplicates.length === 0 && slugUniqueness.uniqueCount === data.length,
    `unique sandbox block slugs: ${slugUniqueness.uniqueCount}/${data.length}`,
    {duplicates: slugUniqueness.duplicates});
  addCheck(section, 'unique-files', pathUniqueness.duplicates.length === 0 && pathUniqueness.uniqueCount === data.length,
    `unique sandbox block target files: ${pathUniqueness.uniqueCount}/${data.length}`,
    {duplicates: pathUniqueness.duplicates});
  addCheck(section, 'component-files-exist', missingFiles.length === 0,
    missingFiles.length === 0
      ? `all ${proofs.length}/${data.length} component files exist with case-sensitive paths`
      : `${missingFiles.length} component file(s) missing`,
    missingFiles);
  addCheck(section, 'files-readable', unreadableFiles.length === 0,
    unreadableFiles.length === 0 ? 'all component files are readable' : `${unreadableFiles.length} component file(s) unreadable`,
    unreadableFiles);
  addCheck(section, 'raw-sources-nonempty', emptyFiles.length === 0,
    emptyFiles.length === 0
      ? `all ${proofs.length}/${data.length} raw Vue sources are non-empty`
      : `${emptyFiles.length} raw Vue source(s) are empty`,
    emptyFiles);
  addCheck(section, 'vue-sfc-shape', nonVueFiles.length === 0,
    nonVueFiles.length === 0 ? 'every target file contains a Vue script or template block' : `${nonVueFiles.length} target file(s) have no Vue script/template block`,
    nonVueFiles);
  addCheck(section, 'glob-coverage', globMisses.length === 0,
    globMisses.length === 0
      ? `every constructed component/source key is covered by ${glob.pattern}`
      : `${globMisses.length} constructed key(s) are not covered by the active glob`,
    globMisses);

  const scan = scanLocalDependencyClosure(entryFiles);
  addDependencyChecks(section, 'sandbox blocks', scan);

  const allVueFiles = listDirectChildVueFiles(join(paths.sandboxDir, 'blocks'));
  const expectedSet = new Set(entryFiles.map(file => resolve(file)));
  const supportFiles = allVueFiles.filter(file => !expectedSet.has(resolve(file)));
  const resolved = proofs.filter(proof => proof.componentLoader === 'resolved').length;
  const sourceResolved = proofs.filter(proof => proof.rawSourceLoader === 'resolved').length;
  return {
    total: data.length,
    validSchema: data.length - schemaIssues.length,
    uniqueSlugs: slugUniqueness.uniqueCount,
    componentResolved: resolved,
    rawSourceResolved: sourceResolved,
    vueFilesOnDisk: allVueFiles.length,
    supportVueFiles: supportFiles.length,
    dependencyClosureFiles: scan.filesScanned,
    missingRelativeImports: scan.missing.length,
    proofs,
  };
}

function extractTemplateRosterIds(text, fileName) {
  const sourceFile = parseTypeScript(text, fileName, ts.ScriptKind.TS);
  const variables = collectTopLevelVariables(sourceFile);
  const initializer = variables.get('TEMPLATES');
  const unwrapped = initializer ? unwrapExpression(initializer) : null;
  const ids = [];
  const malformed = [];
  if (!unwrapped || !ts.isArrayLiteralExpression(unwrapped)) {
    return {ids, malformed: ['TEMPLATES is not a top-level array literal'], diagnostics: diagnosticRecords(sourceFile)};
  }
  unwrapped.elements.forEach((element, index) => {
    const item = unwrapExpression(element);
    if (!ts.isObjectLiteralExpression(item)) {
      malformed.push(`entry ${index} is not an object literal`);
      return;
    }
    let id;
    for (const property of item.properties) {
      if (ts.isPropertyAssignment(property) && propertyNameText(property.name) === 'id') {
        id = stringLiteralValue(unwrapExpression(property.initializer));
      }
    }
    if (id) ids.push(id);
    else malformed.push(`entry ${index} has no literal id`);
  });
  return {ids, malformed, diagnostics: diagnosticRecords(sourceFile)};
}

function parsePortedTemplateEntries(text, fileName) {
  const sourceFile = parseTypeScript(text, fileName, ts.ScriptKind.TS);
  const objectLiteral = findObjectLiteralVariable(sourceFile, 'PORTED_TEMPLATES');
  const diagnostics = diagnosticRecords(sourceFile);
  if (!objectLiteral) return {entries: [], malformed: ['PORTED_TEMPLATES is not a top-level object literal'], diagnostics};
  const {entries: objectEntries, unsupported} = objectLiteralEntries(objectLiteral);
  const malformed = unsupported.map(kind => `unsupported object member kind ${kind}`);
  const entries = [];
  for (const entry of objectEntries) {
    if (!entry.key) {
      malformed.push('an entry has a non-literal/computed key');
      continue;
    }
    const expression = unwrapExpression(entry.expression);
    if (!ts.isCallExpression(expression) || !ts.isIdentifier(expression.expression) || expression.expression.text !== 'portedTemplate') {
      malformed.push(`${entry.key}: value is not a portedTemplate(...) call`);
      continue;
    }
    const args = expression.arguments;
    const label = stringLiteralValue(args[0]);
    const file = stringLiteralValue(args[1]);
    const image = args.length > 2 ? stringLiteralValue(args[2]) : undefined;
    if (!label || !file || (args.length > 2 && !image)) {
      malformed.push(`${entry.key}: label/file/image arguments are not string literals`);
      continue;
    }
    entries.push({id: entry.key, label, file, image});
  }
  return {entries, malformed, diagnostics};
}

function auditPortedTemplates() {
  const section = 'portedTemplates';
  const registryText = readTextCaseSensitive(paths.portedTemplatesTs);
  addCheck(section, 'registry-readable', registryText != null,
    registryText != null ? `${displayPath(paths.portedTemplatesTs)} is readable` : `${displayPath(paths.portedTemplatesTs)} is missing or unreadable`);
  if (registryText == null) {
    return {total: 0, resolved: 0, rawSourceResolved: 0, proofs: []};
  }
  const glob = auditGlobPair(section, registryText, paths.portedTemplatesTs, '../../templates/*/*.vue');

  const strictThrow = /if\s*\(\s*!loadComponent\s*\|\|\s*!loadSource\s*\)\s*throw\s+new\s+Error/.test(registryText);
  addCheck(section, 'missing-loader-throws', strictThrow,
    strictThrow
      ? 'portedTemplate() throws explicitly when either loader is absent'
      : 'portedTemplate() does not visibly throw when either loader is absent');
  const sharedPath = registryText.includes('const path = `../../templates/${file}`;') &&
    registryText.includes('components[path]') && registryText.includes('sources[path]');
  addCheck(section, 'component-and-source-share-path', sharedPath,
    sharedPath
      ? 'component and raw-source loaders are indexed by the same constructed template path'
      : 'cannot prove component and raw-source loaders share the same constructed template path');
  const sourcePath = registryText.includes('sourcePath: `apps/playground/src/templates/${file}`');
  addCheck(section, 'source-path-derived-from-file', sourcePath,
    sourcePath
      ? 'sourcePath is derived directly from the same file argument'
      : 'cannot prove sourcePath is derived directly from the file argument');

  const parsed = parsePortedTemplateEntries(registryText, paths.portedTemplatesTs);
  addCheck(section, 'registry-syntax', parsed.diagnostics.length === 0,
    parsed.diagnostics.length === 0 ? 'portedTemplates.ts parses cleanly' : `${parsed.diagnostics.length} syntax error(s) in portedTemplates.ts`,
    parsed.diagnostics);
  addCheck(section, 'registry-shape', parsed.malformed.length === 0,
    parsed.malformed.length === 0 ? 'every PORTED_TEMPLATES value is a literal portedTemplate(label, file, image?) call' : `${parsed.malformed.length} malformed registry entrie(s)`,
    parsed.malformed);
  addCheck(section, 'count', parsed.entries.length === options.expected.portedTemplates,
    `ported template ids: actual ${parsed.entries.length}, expected ${options.expected.portedTemplates}`);

  const templateRosterText = readTextCaseSensitive(paths.templatesTs);
  let rosterIds = [];
  if (templateRosterText != null) {
    const roster = extractTemplateRosterIds(templateRosterText, paths.templatesTs);
    rosterIds = roster.ids;
    addCheck(section, 'official-roster-readable', roster.diagnostics.length === 0 && roster.malformed.length === 0,
      roster.diagnostics.length === 0 && roster.malformed.length === 0
        ? `official TEMPLATES roster exposes ${roster.ids.length} literal ids`
        : 'official TEMPLATES roster could not be fully read as literal ids',
      {diagnostics: roster.diagnostics, malformed: roster.malformed});
  } else {
    addCheck(section, 'official-roster-readable', false, `${displayPath(paths.templatesTs)} is missing or unreadable`);
  }
  addCheck(section, 'official-roster-count', rosterIds.length === options.expected.officialTemplates,
    `official template roster ids: actual ${rosterIds.length}, expected ${options.expected.officialTemplates}`);

  const ids = parsed.entries.map(entry => entry.id);
  const files = parsed.entries.map(entry => entry.file);
  const idUniqueness = uniqueValues(ids);
  const fileUniqueness = uniqueValues(files);
  addCheck(section, 'unique-ids', idUniqueness.duplicates.length === 0 && idUniqueness.uniqueCount === parsed.entries.length,
    `unique ported template ids: ${idUniqueness.uniqueCount}/${parsed.entries.length}`,
    {duplicates: idUniqueness.duplicates});
  addCheck(section, 'unique-files', fileUniqueness.duplicates.length === 0 && fileUniqueness.uniqueCount === parsed.entries.length,
    `unique ported template files: ${fileUniqueness.uniqueCount}/${parsed.entries.length}`,
    {duplicates: fileUniqueness.duplicates});

  const missingInPorted = rosterIds.filter(id => !ids.includes(id));
  const extraInPorted = ids.filter(id => !rosterIds.includes(id));
  addCheck(section, 'official-roster-alignment', missingInPorted.length === 0 && extraInPorted.length === 0,
    missingInPorted.length === 0 && extraInPorted.length === 0
      ? `PORTED_TEMPLATES and TEMPLATES align on ${ids.length}/${rosterIds.length} ids`
      : 'PORTED_TEMPLATES and TEMPLATES id sets differ',
    {missingInPorted, extraInPorted});

  const proofs = [];
  const entryFiles = [];
  const missingFiles = [];
  const unreadableFiles = [];
  const emptyFiles = [];
  const nonVueFiles = [];
  const unsafeFiles = [];
  const globMisses = [];
  const missingImages = [];

  for (const entry of parsed.entries) {
    const fileIssues = [];
    if (!/^[\w.-]+(?:\/[\w.-]+)*\.vue$/.test(entry.file) || entry.file.includes('..')) {
      fileIssues.push(`template file is not a safe nested .vue path: ${entry.file}`);
    }
    const globKey = `../../templates/${entry.file}`;
    const absPath = resolve(paths.dataDir, globKey);
    const insideTemplates = absPath === paths.templatesRoot || absPath.startsWith(paths.templatesRoot + sep);
    if (!insideTemplates) fileIssues.push(`resolved path escapes src/templates: ${displayPath(absPath)}`);
    if (fileIssues.length === 0) entryFiles.push(absPath);
    const inGlob = matchesSimpleGlob(glob.pattern, globKey);
    const snapshot = insideTemplates ? fileSnapshot(absPath) : {exists: false, path: displayPath(absPath)};
    if (fileIssues.length) unsafeFiles.push({id: entry.id, file: entry.file, issues: fileIssues});
    if (insideTemplates && !snapshot.exists) missingFiles.push({id: entry.id, file: entry.file, path: displayPath(absPath)});
    if (snapshot.exists && !snapshot.readable) unreadableFiles.push({id: entry.id, path: displayPath(absPath)});
    if (snapshot.exists && snapshot.readable && !snapshot.nonEmpty) emptyFiles.push({id: entry.id, path: displayPath(absPath)});
    if (snapshot.exists && snapshot.readable && !snapshot.hasVueBlock) nonVueFiles.push({id: entry.id, path: displayPath(absPath)});
    if (!inGlob) globMisses.push({id: entry.id, key: globKey, pattern: glob.pattern});
    let imageProof;
    if (entry.image) {
      const imagePath = resolve(paths.publicRoot, entry.image.replace(/^\//, ''));
      imageProof = fileSnapshot(imagePath);
      if (!imageProof.exists) missingImages.push({id: entry.id, image: entry.image, path: displayPath(imagePath)});
    }
    proofs.push({
      id: entry.id,
      label: entry.label,
      file: entry.file,
      globKey,
      componentLoader: inGlob && snapshot.exists ? 'resolved' : 'missing',
      rawSourceLoader: inGlob && snapshot.exists && snapshot.nonEmpty ? 'resolved' : 'missing',
      sourcePath: `apps/playground/src/templates/${entry.file}`,
      target: {...snapshot, text: undefined},
      image: imageProof ? {...imageProof, text: undefined} : undefined,
      status: fileIssues.length === 0 && inGlob && snapshot.exists && snapshot.readable && snapshot.nonEmpty && snapshot.hasVueBlock ? 'pass' : 'fail',
    });
  }

  addCheck(section, 'safe-template-paths', unsafeFiles.length === 0,
    unsafeFiles.length === 0 ? 'all template file arguments are safe nested .vue paths inside src/templates' : `${unsafeFiles.length} unsafe template file path(s)`,
    unsafeFiles);
  addCheck(section, 'template-files-exist', missingFiles.length === 0,
    missingFiles.length === 0
      ? `all ${proofs.length}/${parsed.entries.length} template component files exist with case-sensitive paths`
      : `${missingFiles.length} template component file(s) missing`,
    missingFiles);
  addCheck(section, 'files-readable', unreadableFiles.length === 0,
    unreadableFiles.length === 0 ? 'all template files are readable' : `${unreadableFiles.length} template file(s) unreadable`,
    unreadableFiles);
  addCheck(section, 'raw-sources-nonempty', emptyFiles.length === 0,
    emptyFiles.length === 0
      ? `all ${proofs.length}/${parsed.entries.length} raw template sources are non-empty`
      : `${emptyFiles.length} raw template source(s) are empty`,
    emptyFiles);
  addCheck(section, 'vue-sfc-shape', nonVueFiles.length === 0,
    nonVueFiles.length === 0 ? 'every target template file contains a Vue script or template block' : `${nonVueFiles.length} target file(s) have no Vue script/template block`,
    nonVueFiles);
  addCheck(section, 'glob-coverage', globMisses.length === 0,
    globMisses.length === 0
      ? `every constructed component/source key is covered by ${glob.pattern}`
      : `${globMisses.length} constructed key(s) are not covered by the active glob`,
    globMisses);
  if (missingImages.length) {
    addWarning(section, 'preview-images-missing', `${missingImages.length} optional preview image(s) are missing`, missingImages);
  }

  const scan = scanLocalDependencyClosure(entryFiles);
  addDependencyChecks(section, 'ported templates', scan);

  const resolved = proofs.filter(proof => proof.componentLoader === 'resolved').length;
  const sourceResolved = proofs.filter(proof => proof.rawSourceLoader === 'resolved').length;
  return {
    total: parsed.entries.length,
    officialRosterTotal: rosterIds.length,
    alignedWithOfficialRoster: missingInPorted.length === 0 && extraInPorted.length === 0,
    componentResolved: resolved,
    rawSourceResolved: sourceResolved,
    dependencyClosureFiles: scan.filesScanned,
    missingRelativeImports: scan.missing.length,
    proofs,
  };
}

function normalizeSandboxHref(href) {
  return (href.split('?', 1)[0] ?? '').replace(/^\/+|\/+$/g, '');
}

function extractLabsFromSandboxPage() {
  const container = parseScriptContainer(paths.sandboxPageVue);
  if (container.readError) return {error: 'SandboxPage.vue is missing or unreadable', entries: [], diagnostics: []};
  const diagnostics = [];
  for (const part of container.parts) {
    diagnostics.push(...diagnosticRecords(part.sourceFile).map(record => ({...record, file: displayPath(paths.sandboxPageVue)})));
    const objectLiteral = findObjectLiteralVariable(part.sourceFile, 'labs');
    if (!objectLiteral) continue;
    const variables = collectTopLevelVariables(part.sourceFile);
    const {entries, unsupported} = objectLiteralEntries(objectLiteral);
    return {entries, unsupported, variables, diagnostics, sourceFile: part.sourceFile};
  }
  return {error: 'No top-level labs object literal found in SandboxPage.vue script', entries: [], diagnostics};
}

function validateVueTarget(absPath) {
  return fileSnapshot(absPath);
}

function auditSandboxCatalog() {
  const section = 'sandboxCatalog';
  const catalog = readJsonFile(paths.catalogJson, section);
  if (!Array.isArray(catalog)) {
    addCheck(section, 'json-array', false, `${displayPath(paths.catalogJson)} is not a JSON array`);
    return {total: 0, resolved: 0, proofs: []};
  }
  addCheck(section, 'json-array', true, `${displayPath(paths.catalogJson)} is a JSON array`);

  const schemaIssues = [];
  const pages = [];
  catalog.forEach((group, groupIndex) => {
    if (!isObject(group) || typeof group.label !== 'string' || typeof group.slug !== 'string' || !Array.isArray(group.pages)) {
      schemaIssues.push({groupIndex, issue: 'group must have label, slug and pages[]'});
      return;
    }
    group.pages.forEach((page, pageIndex) => {
      if (!isObject(page) || typeof page.name !== 'string' || typeof page.href !== 'string' || typeof page.description !== 'string') {
        schemaIssues.push({groupIndex, pageIndex, issue: 'page must have name, href and description'});
        return;
      }
      pages.push({...page, group: group.slug, route: normalizeSandboxHref(page.href)});
    });
  });
  addCheck(section, 'schema', schemaIssues.length === 0,
    schemaIssues.length === 0 ? `catalog has ${catalog.length} groups and ${pages.length} well-formed page entries` : `${schemaIssues.length} catalog schema issue(s)`,
    schemaIssues);
  addCheck(section, 'count', pages.length === options.expected.catalogEntries,
    `sandbox catalog entries: actual ${pages.length}, expected ${options.expected.catalogEntries}`);

  const hrefUniqueness = uniqueValues(pages.map(page => page.route));
  addCheck(section, 'unique-routes', hrefUniqueness.duplicates.length === 0 && hrefUniqueness.uniqueCount === pages.length,
    `unique normalized catalog routes: ${hrefUniqueness.uniqueCount}/${pages.length}`,
    {duplicates: hrefUniqueness.duplicates});

  const labs = extractLabsFromSandboxPage();
  addCheck(section, 'sandbox-page-readable', !labs.error,
    labs.error ?? 'SandboxPage.vue labs registry is present and parseable');
  addCheck(section, 'sandbox-page-script-syntax', labs.diagnostics?.length === 0,
    labs.diagnostics?.length === 0 ? 'SandboxPage.vue script parses cleanly' : `${labs.diagnostics?.length ?? 0} syntax error(s) in SandboxPage.vue`,
    labs.diagnostics);
  if (labs.unsupported?.length) {
    addCheck(section, 'labs-object-shape', false, `labs object contains unsupported member kind(s): ${labs.unsupported.join(', ')}`);
  } else {
    addCheck(section, 'labs-object-shape', true, 'labs object contains only literal keyed component assignments');
  }

  const labMap = new Map();
  const duplicateLabKeys = [];
  for (const entry of labs.entries ?? []) {
    if (!entry.key) continue;
    if (labMap.has(entry.key)) duplicateLabKeys.push(entry.key);
    labMap.set(entry.key, entry.expression);
  }
  addCheck(section, 'labs-unique-keys', duplicateLabKeys.length === 0,
    `labs registry exposes ${labMap.size} unique routes`, {duplicates: duplicateLabKeys});

  const proofs = [];
  const componentFiles = [];
  const missingMappings = [];
  const unresolvedExpressions = [];
  const missingFiles = [];
  const unreadableFiles = [];
  const emptyFiles = [];
  const nonVueFiles = [];
  const unsafeRoutes = [];

  for (const page of pages) {
    const routeProof = {
      name: page.name,
      group: page.group,
      href: page.href,
      route: page.route,
      status: 'fail',
    };
    if (!/^pages\/[\w-]+(?:\/[\w-]+)*$/.test(page.route)) {
      unsafeRoutes.push({name: page.name, href: page.href, route: page.route});
      proofs.push({...routeProof, reason: 'unsafe-or-unexpected-route'});
      continue;
    }
    const expression = labMap.get(page.route);
    if (!expression) {
      missingMappings.push({name: page.name, href: page.href, route: page.route});
      proofs.push({...routeProof, reason: 'no-labs-entry'});
      continue;
    }
    const resolution = resolveComponentImportExpression(expression, labs.variables ?? new Map());
    if (!resolution?.specifier || !resolution.specifier.endsWith('.vue')) {
      unresolvedExpressions.push({name: page.name, href: page.href, route: page.route});
      proofs.push({...routeProof, reason: 'component-expression-not-static-vue-import'});
      continue;
    }
    const componentPath = resolve(paths.sandboxDir, resolution.specifier);
    const insideSandbox = componentPath === paths.sandboxDir || componentPath.startsWith(paths.sandboxDir + sep);
    const snapshot = insideSandbox ? validateVueTarget(componentPath) : {exists: false, path: displayPath(componentPath)};
    if (insideSandbox) componentFiles.push(componentPath);
    if (!insideSandbox || !snapshot.exists) missingFiles.push({name: page.name, route: page.route, import: resolution.specifier, path: displayPath(componentPath)});
    if (snapshot.exists && !snapshot.readable) unreadableFiles.push({name: page.name, route: page.route, path: displayPath(componentPath)});
    if (snapshot.exists && snapshot.readable && !snapshot.nonEmpty) emptyFiles.push({name: page.name, route: page.route, path: displayPath(componentPath)});
    if (snapshot.exists && snapshot.readable && !snapshot.hasVueBlock) nonVueFiles.push({name: page.name, route: page.route, path: displayPath(componentPath)});
    proofs.push({
      ...routeProof,
      import: resolution.specifier,
      component: {...snapshot, text: undefined},
      status: insideSandbox && snapshot.exists && snapshot.readable && snapshot.nonEmpty && snapshot.hasVueBlock ? 'pass' : 'fail',
    });
  }

  addCheck(section, 'route-format', unsafeRoutes.length === 0,
    unsafeRoutes.length === 0 ? 'every catalog href normalizes to a safe pages/ route' : `${unsafeRoutes.length} catalog route(s) have an unsafe or unexpected format`,
    unsafeRoutes);
  addCheck(section, 'catalog-routes-have-labs', missingMappings.length === 0,
    missingMappings.length === 0
      ? `all ${pages.length}/${pages.length} catalog routes have a labs entry`
      : `${missingMappings.length} catalog route(s) have no labs entry`,
    missingMappings);
  addCheck(section, 'component-imports-static', unresolvedExpressions.length === 0,
    unresolvedExpressions.length === 0
      ? 'every catalog labs entry resolves statically to a Vue defineAsyncComponent import'
      : `${unresolvedExpressions.length} catalog labs entrie(s) do not resolve to a static Vue import`,
    unresolvedExpressions);
  addCheck(section, 'component-files-exist', missingFiles.length === 0,
    missingFiles.length === 0
      ? `all ${proofs.filter(proof => proof.status === 'pass').length}/${pages.length} catalog component files exist with case-sensitive paths`
      : `${missingFiles.length} catalog component file(s) missing or outside sandbox`,
    missingFiles);
  addCheck(section, 'files-readable', unreadableFiles.length === 0,
    unreadableFiles.length === 0 ? 'all catalog component files are readable' : `${unreadableFiles.length} catalog component file(s) unreadable`,
    unreadableFiles);
  addCheck(section, 'component-sources-nonempty', emptyFiles.length === 0,
    emptyFiles.length === 0 ? 'all catalog component files are non-empty' : `${emptyFiles.length} catalog component file(s) are empty`,
    emptyFiles);
  addCheck(section, 'vue-sfc-shape', nonVueFiles.length === 0,
    nonVueFiles.length === 0 ? 'every catalog component file contains a Vue script or template block' : `${nonVueFiles.length} catalog component file(s) have no Vue script/template block`,
    nonVueFiles);

  const scan = scanLocalDependencyClosure([...new Set(componentFiles)]);
  addDependencyChecks(section, 'sandbox catalog', scan);

  return {
    total: pages.length,
    groups: catalog.length,
    registeredLabRoutes: labMap.size,
    resolved: proofs.filter(proof => proof.status === 'pass').length,
    dependencyClosureFiles: scan.filesScanned,
    missingRelativeImports: scan.missing.length,
    proofs,
  };
}

function extractMotionPages() {
  const text = readTextCaseSensitive(paths.motionNavigationTs);
  if (text == null) return {error: 'motionLabNavigation.ts is missing or unreadable', entries: [], diagnostics: []};
  const sourceFile = parseTypeScript(text, paths.motionNavigationTs, ts.ScriptKind.TS);
  const diagnostics = diagnosticRecords(sourceFile).map(record => ({...record, file: displayPath(paths.motionNavigationTs)}));
  const objectLiteral = findObjectLiteralVariable(sourceFile, 'pages');
  if (!objectLiteral) return {error: 'No top-level pages object literal found in motionLabNavigation.ts', entries: [], diagnostics};
  const variables = collectTopLevelVariables(sourceFile);
  const {entries, unsupported} = objectLiteralEntries(objectLiteral);
  return {entries, unsupported, variables, diagnostics, text, sourceFile};
}

function extractMotionSections() {
  const text = readTextCaseSensitive(paths.motionSectionsTs);
  if (text == null) return {error: 'motionLabSections.ts is missing or unreadable', entries: [], diagnostics: []};
  const sourceFile = parseTypeScript(text, paths.motionSectionsTs, ts.ScriptKind.TS);
  const diagnostics = diagnosticRecords(sourceFile).map(record => ({...record, file: displayPath(paths.motionSectionsTs)}));
  const variables = collectTopLevelVariables(sourceFile);
  const initializer = variables.get('MOTION_SECTIONS');
  const unwrapped = initializer ? unwrapExpression(initializer) : null;
  const entries = [];
  const malformed = [];
  if (!unwrapped || !ts.isArrayLiteralExpression(unwrapped)) {
    return {entries, malformed: ['MOTION_SECTIONS is not a top-level array literal'], diagnostics, text};
  }
  unwrapped.elements.forEach((element, index) => {
    const item = unwrapExpression(element);
    if (!ts.isObjectLiteralExpression(item)) {
      malformed.push(`entry ${index} is not an object literal`);
      return;
    }
    const values = {};
    for (const property of item.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const key = propertyNameText(property.name);
      if (!key) continue;
      values[key] = stringLiteralValue(unwrapExpression(property.initializer));
    }
    if (!values.href || !values.title || !values.group) {
      malformed.push(`entry ${index} does not expose literal href/title/group strings`);
      return;
    }
    entries.push({
      href: values.href,
      title: values.title,
      group: values.group,
      route: normalizeSandboxHref(values.href),
    });
  });
  return {entries, malformed, diagnostics, text};
}

function auditMotionLab() {
  const section = 'motionLab';
  const extracted = extractMotionPages();
  addCheck(section, 'navigation-readable', !extracted.error,
    extracted.error ?? 'motionLabNavigation.ts pages registry is present and parseable');
  addCheck(section, 'navigation-syntax', extracted.diagnostics?.length === 0,
    extracted.diagnostics?.length === 0 ? 'motionLabNavigation.ts parses cleanly' : `${extracted.diagnostics?.length ?? 0} syntax error(s)`,
    extracted.diagnostics);
  addCheck(section, 'pages-object-shape', !(extracted.unsupported?.length),
    extracted.unsupported?.length
      ? `Motion Lab pages object contains unsupported member kind(s): ${extracted.unsupported.join(', ')}`
      : 'Motion Lab pages object contains only literal keyed component assignments');

  const sections = extractMotionSections();
  addCheck(section, 'section-registry-readable', !sections.error,
    sections.error ?? 'motionLabSections.ts section registry is present and parseable');
  addCheck(section, 'section-registry-syntax', sections.diagnostics?.length === 0,
    sections.diagnostics?.length === 0 ? 'motionLabSections.ts parses cleanly' : `${sections.diagnostics?.length ?? 0} syntax error(s)`,
    sections.diagnostics);
  addCheck(section, 'section-registry-shape', !(sections.malformed?.length),
    sections.malformed?.length
      ? `${sections.malformed.length} malformed MOTION_SECTIONS entrie(s)`
      : `MOTION_SECTIONS exposes ${sections.entries.length} literal navigation entries`,
    sections.malformed);

  const keys = [];
  const proofs = [];
  const componentFiles = [];
  const duplicateKeys = [];
  const seen = new Set();
  const invalidKeys = [];
  const unresolvedExpressions = [];
  const missingFiles = [];
  const unreadableFiles = [];
  const emptyFiles = [];
  const nonVueFiles = [];

  for (const entry of extracted.entries ?? []) {
    const key = entry.key;
    if (!key) continue;
    if (seen.has(key)) duplicateKeys.push(key);
    seen.add(key);
    keys.push(key);
    const isOverview = key === 'pages/motion-lab';
    const isSubpage = /^pages\/motion-lab\/[\w-]+$/.test(key);
    if (!isOverview && !isSubpage) invalidKeys.push(key);
    const resolution = resolveComponentImportExpression(entry.expression, extracted.variables ?? new Map());
    if (!resolution?.specifier || !resolution.specifier.endsWith('.vue')) {
      unresolvedExpressions.push({route: key});
      proofs.push({route: key, kind: isOverview ? 'overview' : 'subpage', status: 'fail', reason: 'component-expression-not-static-vue-import'});
      continue;
    }
    const baseDir = dirname(paths.motionNavigationTs);
    const componentPath = resolve(baseDir, resolution.specifier);
    const insideSandbox = componentPath === paths.sandboxDir || componentPath.startsWith(paths.sandboxDir + sep);
    const snapshot = insideSandbox ? validateVueTarget(componentPath) : {exists: false, path: displayPath(componentPath)};
    if (insideSandbox) componentFiles.push(componentPath);
    if (!insideSandbox || !snapshot.exists) missingFiles.push({route: key, import: resolution.specifier, path: displayPath(componentPath)});
    if (snapshot.exists && !snapshot.readable) unreadableFiles.push({route: key, path: displayPath(componentPath)});
    if (snapshot.exists && snapshot.readable && !snapshot.nonEmpty) emptyFiles.push({route: key, path: displayPath(componentPath)});
    if (snapshot.exists && snapshot.readable && !snapshot.hasVueBlock) nonVueFiles.push({route: key, path: displayPath(componentPath)});
    proofs.push({
      route: key,
      kind: isOverview ? 'overview' : 'subpage',
      import: resolution.specifier,
      component: {...snapshot, text: undefined},
      status: insideSandbox && snapshot.exists && snapshot.readable && snapshot.nonEmpty && snapshot.hasVueBlock ? 'pass' : 'fail',
    });
  }

  const overviewCount = keys.filter(key => key === 'pages/motion-lab').length;
  const subpageCount = keys.filter(key => /^pages\/motion-lab\/[\w-]+$/.test(key)).length;
  addCheck(section, 'count-total', keys.length === options.expected.motionLabTotal,
    `Motion Lab routes: actual ${keys.length}, expected ${options.expected.motionLabTotal} (1 overview + ${options.expected.motionLabSubpages} subpages)`);
  addCheck(section, 'count-overview-and-subpages', overviewCount === 1 && subpageCount === options.expected.motionLabSubpages,
    `Motion Lab overview/subpages: actual ${overviewCount} + ${subpageCount}, expected 1 + ${options.expected.motionLabSubpages}`);
  addCheck(section, 'unique-routes', duplicateKeys.length === 0,
    `unique Motion Lab routes: ${seen.size}/${keys.length}`, {duplicates: duplicateKeys});
  addCheck(section, 'route-format', invalidKeys.length === 0,
    invalidKeys.length === 0 ? 'every Motion Lab registry key is the overview route or a direct subpage route' : `${invalidKeys.length} invalid Motion Lab route key(s)`,
    invalidKeys);

  const sectionRoutes = sections.entries.map(entry => entry.route);
  const sectionRouteUniqueness = uniqueValues(sectionRoutes);
  addCheck(section, 'section-count-and-uniqueness', sectionRoutes.length === options.expected.motionLabTotal && sectionRouteUniqueness.duplicates.length === 0,
    `Motion Lab navigation entries: actual ${sectionRoutes.length}, unique ${sectionRouteUniqueness.uniqueCount}, expected ${options.expected.motionLabTotal}`,
    {duplicates: sectionRouteUniqueness.duplicates});
  const sectionsWithoutComponents = sectionRoutes.filter(route => !keys.includes(route));
  const componentsWithoutSections = keys.filter(key => !sectionRoutes.includes(key));
  addCheck(section, 'section-component-alignment', sectionsWithoutComponents.length === 0 && componentsWithoutSections.length === 0,
    sectionsWithoutComponents.length === 0 && componentsWithoutSections.length === 0
      ? `MOTION_SECTIONS and component pages align on ${sectionRoutes.length}/${keys.length} routes`
      : 'MOTION_SECTIONS and component pages route sets differ',
    {sectionsWithoutComponents, componentsWithoutSections});

  addCheck(section, 'component-imports-static', unresolvedExpressions.length === 0,
    unresolvedExpressions.length === 0
      ? 'every Motion Lab route resolves statically to a Vue defineAsyncComponent import'
      : `${unresolvedExpressions.length} Motion Lab route(s) do not resolve to a static Vue import`,
    unresolvedExpressions);
  addCheck(section, 'component-files-exist', missingFiles.length === 0,
    missingFiles.length === 0
      ? `all ${proofs.filter(proof => proof.status === 'pass').length}/${keys.length} Motion Lab component files exist with case-sensitive paths`
      : `${missingFiles.length} Motion Lab component file(s) missing or outside sandbox`,
    missingFiles);
  addCheck(section, 'files-readable', unreadableFiles.length === 0,
    unreadableFiles.length === 0 ? 'all Motion Lab component files are readable' : `${unreadableFiles.length} Motion Lab component file(s) unreadable`,
    unreadableFiles);
  addCheck(section, 'component-sources-nonempty', emptyFiles.length === 0,
    emptyFiles.length === 0 ? 'all Motion Lab component files are non-empty' : `${emptyFiles.length} Motion Lab component file(s) are empty`,
    emptyFiles);
  addCheck(section, 'vue-sfc-shape', nonVueFiles.length === 0,
    nonVueFiles.length === 0 ? 'every Motion Lab component file contains a Vue script or template block' : `${nonVueFiles.length} Motion Lab component file(s) have no Vue script/template block`,
    nonVueFiles);

  const localLookup = extracted.text ? /Object\.hasOwn\(pages,\s*slug\)/.test(extracted.text) : false;
  addCheck(section, 'explicit-local-lookup', localLookup,
    localLookup
      ? 'motionLabLocalPage() looks up only own static pages entries'
      : 'cannot prove motionLabLocalPage() uses the static pages registry directly');

  const scan = scanLocalDependencyClosure([...new Set(componentFiles)]);
  addDependencyChecks(section, 'Motion Lab', scan);

  return {
    total: keys.length,
    overview: overviewCount,
    subpages: subpageCount,
    navigationSections: sections.entries.length,
    alignedWithNavigationSections: sectionsWithoutComponents.length === 0 && componentsWithoutSections.length === 0,
    resolved: proofs.filter(proof => proof.status === 'pass').length,
    dependencyClosureFiles: scan.filesScanned,
    missingRelativeImports: scan.missing.length,
    proofs,
  };
}

function runAudit() {
  const started = performance.now();
  const blocks = auditSandboxBlocks();
  const portedTemplates = auditPortedTemplates();
  const sandboxCatalog = auditSandboxCatalog();
  const motionLab = auditMotionLab();
  report.summary = {
    durationMs: Math.round((performance.now() - started) * 100) / 100,
    errors: report.failures.length,
    warnings: report.warnings.length,
    sandboxBlocks: {
      total: blocks.total,
      expected: options.expected.blocks,
      validSchema: blocks.validSchema,
      uniqueSlugs: blocks.uniqueSlugs,
      componentResolved: blocks.componentResolved,
      rawSourceResolved: blocks.rawSourceResolved,
      vueFilesOnDisk: blocks.vueFilesOnDisk,
      supportVueFiles: blocks.supportVueFiles,
      dependencyClosureFiles: blocks.dependencyClosureFiles,
      missingRelativeImports: blocks.missingRelativeImports,
    },
    portedTemplates: {
      total: portedTemplates.total,
      expected: options.expected.portedTemplates,
      officialRosterTotal: portedTemplates.officialRosterTotal,
      alignedWithOfficialRoster: portedTemplates.alignedWithOfficialRoster,
      componentResolved: portedTemplates.componentResolved,
      rawSourceResolved: portedTemplates.rawSourceResolved,
      dependencyClosureFiles: portedTemplates.dependencyClosureFiles,
      missingRelativeImports: portedTemplates.missingRelativeImports,
    },
    sandboxCatalog: {
      total: sandboxCatalog.total,
      expected: options.expected.catalogEntries,
      groups: sandboxCatalog.groups,
      registeredLabRoutes: sandboxCatalog.registeredLabRoutes,
      componentEntryResolved: sandboxCatalog.resolved,
      dependencyClosureFiles: sandboxCatalog.dependencyClosureFiles,
      missingRelativeImports: sandboxCatalog.missingRelativeImports,
    },
    motionLab: {
      total: motionLab.total,
      expected: options.expected.motionLabTotal,
      overview: motionLab.overview,
      subpages: motionLab.subpages,
      expectedSubpages: options.expected.motionLabSubpages,
      navigationSections: motionLab.navigationSections,
      alignedWithNavigationSections: motionLab.alignedWithNavigationSections,
      componentEntryResolved: motionLab.resolved,
      dependencyClosureFiles: motionLab.dependencyClosureFiles,
      missingRelativeImports: motionLab.missingRelativeImports,
    },
  };
  if (options.includeProofs) {
    report.proofs = {
      sandboxBlocks: blocks.proofs,
      portedTemplates: portedTemplates.proofs,
      sandboxCatalog: sandboxCatalog.proofs,
      motionLab: motionLab.proofs,
    };
  }
  report.ok = report.failures.length === 0;
  return report;
}

function statusLine(label, passed, body) {
  return `${passed ? '✅' : '❌'} ${label}: ${body}`;
}

function printTextReport(finalReport) {
  const s = finalReport.summary;
  const lines = [];
  lines.push('Registry integrity audit');
  lines.push(`status: ${finalReport.ok ? 'PASS' : 'FAIL'} · ${s.errors} failing check group(s) · ${s.warnings} warning(s) · ${s.durationMs}ms`);
  lines.push('');
  const blocksPass = s.sandboxBlocks.total === s.sandboxBlocks.expected &&
    s.sandboxBlocks.componentResolved === s.sandboxBlocks.total &&
    s.sandboxBlocks.rawSourceResolved === s.sandboxBlocks.total &&
    s.sandboxBlocks.validSchema === s.sandboxBlocks.total;
  lines.push(statusLine('Sandbox blocks', blocksPass,
    `entries ${s.sandboxBlocks.total}/${s.sandboxBlocks.expected} · component loaders ${s.sandboxBlocks.componentResolved}/${s.sandboxBlocks.total} · raw sources ${s.sandboxBlocks.rawSourceResolved}/${s.sandboxBlocks.total} · schema ${s.sandboxBlocks.validSchema}/${s.sandboxBlocks.total} · support Vue files ${s.sandboxBlocks.supportVueFiles}`));
  const templatesPass = s.portedTemplates.total === s.portedTemplates.expected &&
    s.portedTemplates.componentResolved === s.portedTemplates.total &&
    s.portedTemplates.rawSourceResolved === s.portedTemplates.total &&
    s.portedTemplates.alignedWithOfficialRoster;
  lines.push(statusLine('Ported templates', templatesPass,
    `ids ${s.portedTemplates.total}/${s.portedTemplates.expected} · component loaders ${s.portedTemplates.componentResolved}/${s.portedTemplates.total} · raw sources ${s.portedTemplates.rawSourceResolved}/${s.portedTemplates.total} · official roster ${s.portedTemplates.officialRosterTotal}/${s.portedTemplates.expected}`));
  const catalogPass = s.sandboxCatalog.total === s.sandboxCatalog.expected &&
    s.sandboxCatalog.componentEntryResolved === s.sandboxCatalog.total;
  lines.push(statusLine('Sandbox catalog entries', catalogPass,
    `entries ${s.sandboxCatalog.total}/${s.sandboxCatalog.expected} · component entries ${s.sandboxCatalog.componentEntryResolved}/${s.sandboxCatalog.total} · groups ${s.sandboxCatalog.groups} · registered lab routes ${s.sandboxCatalog.registeredLabRoutes}`));
  const motionPass = s.motionLab.total === s.motionLab.expected &&
    s.motionLab.componentEntryResolved === s.motionLab.total &&
    s.motionLab.overview === 1 && s.motionLab.subpages === s.motionLab.expectedSubpages &&
    s.motionLab.alignedWithNavigationSections;
  lines.push(statusLine('Motion Lab routes', motionPass,
    `routes ${s.motionLab.total}/${s.motionLab.expected} · component entries ${s.motionLab.componentEntryResolved}/${s.motionLab.total} · overview ${s.motionLab.overview}/1 · subpages ${s.motionLab.subpages}/${s.motionLab.expectedSubpages} · nav sections ${s.motionLab.navigationSections}/${s.motionLab.expected}`));
  lines.push('');
  lines.push('Hard checks: exact counts, schema/unique keys, strict missing-loader behavior, glob coverage, case-sensitive file existence, non-empty Vue sources, static route imports, static literal module specifiers, local relative dependency resolution, and script syntax.');

  if (finalReport.warnings.length) {
    lines.push('');
    lines.push(`Warnings (${finalReport.warnings.length}):`);
    for (const warning of finalReport.warnings) {
      lines.push(`  ⚠️ ${warning.id}: ${warning.message}`);
    }
  }

  if (finalReport.failures.length) {
    lines.push('');
    lines.push(`Failures (${finalReport.failures.length}):`);
    for (const failure of finalReport.failures) {
      lines.push(`  ❌ ${failure.id}: ${failure.message}`);
      if (Array.isArray(failure.details) && failure.details.length) {
        const shown = failure.details.slice(0, 30);
        for (const detail of shown) lines.push(`     - ${JSON.stringify(detail)}`);
        if (failure.details.length > shown.length) lines.push(`     … ${failure.details.length - shown.length} more (use --json for the complete list)`);
      } else if (failure.details && typeof failure.details === 'object') {
        lines.push(`     ${JSON.stringify(failure.details)}`);
      }
    }
  } else {
    lines.push('');
    lines.push('真实缺失: 0。所有登记项均可由本地静态注册表解析到存在的 Vue 组件与非空源码。');
  }
  console.log(lines.join('\n'));
}

try {
  const finalReport = runAudit();
  if (options.json) {
    console.log(JSON.stringify(finalReport, null, options.compact ? 0 : 2));
  } else {
    printTextReport(finalReport);
  }
  process.exitCode = finalReport.ok ? 0 : 1;
} catch (error) {
  const failure = {
    schemaVersion: 1,
    ok: false,
    error: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  };
  if (options.json) console.log(JSON.stringify(failure, null, options.compact ? 0 : 2));
  else console.error(`Registry integrity audit crashed: ${failure.error}\n${failure.stack ?? ''}`);
  process.exitCode = 1;
}
