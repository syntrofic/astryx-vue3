import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const siteRoot = resolve(fileURLToPath(new URL('.', import.meta.url)))
if (!process.argv[2]) throw new Error('Pass the pinned Astryx checkout.')
const sourceRoot = resolve(process.argv[2])
const docs = JSON.parse(readFileSync(resolve(siteRoot, 'astryx-doc-metadata.json'), 'utf8'))
const implementation = JSON.parse(readFileSync(resolve(siteRoot, '../catalog/implementation.json'), 'utf8'))
const sourceRevision = JSON.parse(readFileSync(resolve(siteRoot, '../catalog/astryx.json'), 'utf8')).revision
const localIndex = readFileSync(resolve(siteRoot, '../src/index.ts'), 'utf8')
const localIndexSource = ts.createSourceFile('src/index.ts', localIndex, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
const localSymbols = new Set(localIndexSource.statements.flatMap(statement => {
  if (!ts.isExportDeclaration(statement) || statement.isTypeOnly || !statement.exportClause || !ts.isNamedExports(statement.exportClause)) return []
  return statement.exportClause.elements.filter(element => !element.isTypeOnly).map(element => element.name.text)
}).filter(name => /^S[A-Z]/.test(name)))
const componentAliases = { Selector: 'SSelect', Tab: 'STab', MultiSelector: 'SMultiSelector' }

function propertyName(node) {
  return ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)
    ? node.text : undefined
}

function literal(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (ts.isNumericLiteral(node)) return Number(node.text)
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false
  if (node.kind === ts.SyntaxKind.NullKeyword) return null
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) {
    const value = literal(node.operand)
    return typeof value === 'number' ? -value : undefined
  }
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal)
  if (ts.isObjectLiteralExpression(node)) {
    const result = {}
    for (const property of node.properties) {
      if (ts.isPropertyAssignment(property)) {
        const key = propertyName(property.name)
        if (key !== undefined) {
          const value = literal(property.initializer)
          if (value !== undefined) result[key] = value
        }
      } else if (ts.isShorthandPropertyAssignment(property)) {
        const value = literal(property.name)
        if (value !== undefined) result[property.name.text] = value
      }
    }
    return result
  }
  return undefined
}

function docsObject(sourcePath) {
  const absolutePath = resolve(sourceRoot, sourcePath)
  const source = ts.createSourceFile(absolutePath, readFileSync(absolutePath, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue
    const declaration = statement.declarationList.declarations.find(item => ts.isIdentifier(item.name) && item.name.text === 'docs')
    if (declaration?.initializer && ts.isObjectLiteralExpression(declaration.initializer)) return declaration.initializer
  }
  return undefined
}

function findProperty(object, name) {
  return object.properties.find(property => ts.isPropertyAssignment(property) && propertyName(property.name) === name)
}

function componentRows(object) {
  const entry = findProperty(object, 'components')
  const value = entry && ts.isArrayLiteralExpression(entry.initializer) ? literal(entry.initializer) : []
  return Array.isArray(value) ? value.filter(item => item && typeof item.name === 'string') : []
}

function localSymbol(name, preferred) {
  if (preferred) return preferred
  if (componentAliases[name]) return componentAliases[name]
  const candidate = name.startsWith('S') ? name : `S${name}`
  return localSymbols.has(candidate) ? candidate : null
}

const byName = {}
const bySymbol = {}
for (const [id, metadata] of Object.entries(docs.components)) {
  let object
  try { object = docsObject(metadata.source) }
  catch { continue }
  if (!object) continue
  const pick = key => {
    const prop = findProperty(object, key)
    return prop ? literal(prop.initializer) : undefined
  }
  const usage = pick('usage') ?? {}
  let playground = pick('playground') ?? null
  const name = metadata.name
  const symbol = componentAliases[name] ?? implementation[id]?.component ?? null
  const nested = componentRows(object)
  const primary = nested.find(component => component.name === name)
  const row = {
    id,
    name,
    symbol,
    category: metadata.category ?? null,
    family: pick('group') ?? null,
    description: primary?.description ?? metadata.description ?? '',
    usage: {
      description: usage.description ?? metadata.description ?? '',
      anatomy: usage.anatomy ?? [],
      bestPractices: usage.bestPractices ?? [],
    },
    props: primary?.props ?? pick('props') ?? [],
    typeDefs: primary?.typeDefs ?? pick('typeDefs') ?? [],
    playground,
    accessibility: usage.accessibility ?? [],
    accessibilityThemeCoverage: usage.accessibilityThemeCoverage ?? [],
    params: pick('params') ?? null,
  }
  byName[name] = row
  if (symbol) bySymbol[symbol] = name

  for (const component of nested) {
    if (component.name === name || byName[component.name]) continue
    const nestedSymbol = localSymbol(component.name)
    if (!nestedSymbol || !Array.isArray(component.props)) continue
    byName[component.name] = {
      id: `${id}#${component.name}`,
      name: component.name,
      symbol: nestedSymbol,
      category: metadata.category ?? null,
      family: pick('group') ?? null,
      description: component.description ?? '',
      props: component.props,
      typeDefs: component.typeDefs ?? [],
      playground: null,
      accessibility: [],
      accessibilityThemeCoverage: [],
      params: null,
    }
  }
}

// The existing catalog doesn't have routes for these standalone components.
for (const [name, sourcePath, symbol] of [
  ['IconButton', 'packages/core/src/IconButton/IconButton.doc.mjs', 'SIconButton'],
  ['Selector', 'packages/core/src/Selector/Selector.doc.mjs', 'SSelect'],
  ['TabList', 'packages/core/src/TabList/TabList.doc.mjs', 'STabList'],
]) {
  if (byName[name]) continue
  let object
  try { object = docsObject(sourcePath) }
  catch { continue }
  if (!object) continue
  const pick = key => {
    const prop = findProperty(object, key)
    return prop ? literal(prop.initializer) : undefined
  }
  const usage = pick('usage') ?? {}
  let playground = pick('playground') ?? null
  if (name === 'IconButton') {
    playground ??= { defaults: { label: 'More actions', iconOnly: true, icon: { __element: 'Icon', props: { icon: 'more-horizontal' } } } }
  }
  byName[name] = {
    id: `subcomponent.${name.replace(/[A-Z]/g, (letter, index) => (index ? '-' : '') + letter.toLowerCase())}`,
    name,
    symbol,
    category: pick('category') ?? null,
    family: pick('group') ?? null,
    source: sourcePath,
    displayName: pick('displayName') ?? name,
    description: pick('description') ?? usage.description ?? '',
    usage,
    props: pick('props') ?? [],
    typeDefs: pick('typeDefs') ?? [],
    playground,
    accessibility: usage.accessibility ?? [],
    accessibilityThemeCoverage: usage.accessibilityThemeCoverage ?? [],
    params: pick('params') ?? null,
  }
  bySymbol[symbol] = name
}

const output = { sourceRevision, byName, bySymbol }
writeFileSync(resolve(siteRoot, 'astryx-property-metadata.json'), JSON.stringify(output, null, 2) + '\n')
console.log(`Wrote ${Object.keys(byName).length} component entries to site/astryx-property-metadata.json`)
