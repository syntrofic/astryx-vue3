import { records } from './catalog.mjs'
const migrations = new Map(records.filter(entry => entry.track === 'web' && entry.implementation).map(entry => [
  entry.name, entry.implementation.component,
]))
const legacy = new Map([
  ['Code', 'SCode'], ['Image', 'SImage'], ['Snippet', 'SSnippet'], ['Spacer', 'SSpacer'], ['User', 'SUser'],
])
const importDeclaration = /import\s*\{([^{}]+)\}\s*from\s*(['"])([^'"]+)\2/g
const supported = /^(?:@heroui|@nextui-org)\//
function specifiers(value) {
  return value.split(',').map(spec => spec.trim()).filter(Boolean).map(spec => {
    const [symbol, alias] = spec.split(/\s+as\s+/)
    return { symbol, alias: alias ?? symbol }
  })
}
export function migrationPlan(source) {
  const result = []
  for (const [match, specs, , name] of source.matchAll(importDeclaration)) {
    if (name !== '@syntrofic/ui' && !supported.test(name)) continue
    for (const { symbol, alias } of specifiers(specs)) {
      const target = name === '@syntrofic/ui' ? legacy.get(symbol) : migrations.get(symbol) ?? legacy.get(symbol)
      result.push({ from: name, symbol, alias, target: target ?? null,
        action: name === '@syntrofic/ui' && target ? 'update-import' : target ? 'convert-jsx-to-vue' : 'review' })
    }
  }
  return result
}
export function updateLegacyImports(source) {
  return source.replace(importDeclaration, (match, specs, quote, name) => {
    if (name !== '@syntrofic/ui' || !specifiers(specs).some(spec => legacy.has(spec.symbol))) return match
    const names = specifiers(specs).map(({ symbol, alias }) => {
      const target = legacy.get(symbol) ?? symbol
      return target === alias ? target : target + ' as ' + alias
    })
    return 'import { ' + names.join(', ') + ' } from ' + quote + name + quote
  })
}
