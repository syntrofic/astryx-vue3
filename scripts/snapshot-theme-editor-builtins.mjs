#!/usr/bin/env node
// Extracts the data-only build descriptors from the fixed Astryx theme packages.
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const themes = readdirSync(join(root, 'packages')).filter(name => /^theme-[a-z0-9-]+$/.test(name)).sort();
const nodes = new Set(['name', '__built', 'tokens', 'localTokens', '__localTokenOwners', '__localTokenLineage',
  'components', '__onDark', '__onLight', '__adaptations', '__axes']);

function propertyName(node) {
  if (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)) return node.text;
  throw new Error(`Unsupported property key ${node.getText()}`);
}

function toData(node) {
  if (ts.isObjectLiteralExpression(node)) {
    return Object.fromEntries(node.properties.map(prop => {
      if (!ts.isPropertyAssignment(prop)) throw new Error(`Expected a literal property in ${prop.getText()}`);
      return [propertyName(prop.name), toData(prop.initializer)];
    }));
  }
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(toData);
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand)) {
    return -Number(node.operand.text);
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  throw new Error(`Expected a literal in ${node.getSourceFile().fileName}: ${node.getText()}`);
}

function readConstants(file) {
  const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  return new Map(tree.statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
    .filter(declaration => ts.isIdentifier(declaration.name) && declaration.initializer)
    .map(declaration => [declaration.name.text, declaration.initializer]));
}

const iconData = readConstants(join(root, 'packages/core/src/icons/generated.ts'));
const mappings = toData(iconData.get('themeIconMappings'));
const glyphs = toData(iconData.get('lucideIconGlyphs'));
const iconVersion = toData(iconData.get('iconGeneration'));
if (iconVersion.officialCoreVersion !== '0.7.17') throw new Error(`Unexpected Astryx icon data version ${iconVersion.officialCoreVersion}`);

const records = themes.map(name => {
  const slug = name.slice('theme-'.length);
  const folder = join(root, '.reference/node_modules/@astryxdesign', name);
  const manifest = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
  if (manifest.version !== '0.7.17') throw new Error(`Expected ${name} 0.7.17, got ${manifest.version}`);
  const file = join(folder, manifest.exports['./built'].import);
  const definition = readConstants(file).get(`${slug}Theme`);
  if (!definition || !ts.isObjectLiteralExpression(definition)) {
    throw new Error(`Missing the built ${slug} descriptor in ${file}`);
  }
  const data = Object.fromEntries(definition.properties.flatMap(prop => {
    if (!ts.isPropertyAssignment(prop)) throw new Error(`Unsupported descriptor property ${prop.getText()}`);
    const property = propertyName(prop.name);
    if (property === 'icons') {
      if (!ts.isIdentifier(prop.initializer) || !mappings[slug]) throw new Error(`Missing the Vue glyph registry for ${slug}`);
      const registry = readConstants(join(folder, 'dist/icons.mjs')).get(prop.initializer.text);
      if (!registry || !ts.isObjectLiteralExpression(registry)) throw new Error(`Missing the Astryx icon registry in ${name}`);
      const names = registry.properties.map(entry => propertyName(entry.name)).sort();
      if (names.join(',') !== Object.keys(mappings[slug]).sort().join(',')) {
        throw new Error(`The Vue and Astryx icon slots differ for ${slug}`);
      }
      return [[property, Object.fromEntries(names.map(icon => {
        const glyph = glyphs[mappings[slug][icon]];
        if (!glyph) throw new Error(`Missing the SVG glyph for ${slug}/${icon}`);
        return [icon, glyph];
      }))]];
    }
    if (!nodes.has(property)) throw new Error(`Unexpected ${name} build property ${property}`);
    return [[property, toData(prop.initializer)]];
  }));
  if (data.name !== slug || data.__built !== true || !data.tokens || !data.icons) throw new Error(`Invalid built data in ${file}`);
  return [slug, data];
});

const rows = records.map(([name, data]) => `    ${JSON.stringify(name)}: ${JSON.stringify(data)}`);
writeFileSync(join(root, 'scripts/theme-editor-builtins.generated.json'), `{"version":"0.7.17","themes":{\n${rows.join(',\n')}\n}}\n`);
console.log(`Extracted ${records.length} built-in theme descriptors with ${records.reduce((sum, [, theme]) => sum + Object.keys(theme.icons).length, 0)} icon slots`);
