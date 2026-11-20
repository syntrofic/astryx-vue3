import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'))
const catalog = await readJson('../catalog/parity.json')
const implementation = await readJson('../catalog/implementation.json')
const manifest = await readJson('../package.json')
const counts = { web: 73, 'web-pro': 65, native: 39, 'native-pro': 53 }
for (const [track, count] of Object.entries(counts)) {
  assert.equal(catalog.components.filter(entry => entry.track === track).length, count, track)
}
assert.equal(catalog.packageExports.length, 18)
assert.equal(catalog.platform.filter(entry => entry.id.startsWith('T-')).length, 7)
assert.equal(catalog.agentUI.length, 57)
assert.equal(catalog.legacyBlocks.length, 34)

const entries = [
  ...catalog.components, ...catalog.packageExports, ...catalog.platform, ...catalog.agentUI, ...catalog.legacyBlocks,
]
const ids = new Set(entries.map(entry => entry.id))
assert.equal(ids.size, entries.length, 'Duplicate catalog IDs')
const reviewNumbers = new Set()
for (const [id, entry] of Object.entries(implementation)) {
  assert(ids.has(id), `Unknown coverage ID ${id}`)
  assert(entry.component, `Missing component reference for ${id}`)
  await access(new URL(`../src/components/${entry.component}.vue`, import.meta.url))
  const subpath = catalog.packageExports.find(item => item.track === 'web' && item.id === id)?.name
  if (subpath) assert.equal(manifest.exports[subpath]?.types, `./dist/components/${entry.component}.vue.d.ts`, subpath)
  if (entry.review) {
    assert(/^\d{3,}$/.test(entry.reviewNumber), `Missing review number for ${id}`)
    assert(!reviewNumbers.has(entry.reviewNumber), `Duplicate review number ${entry.reviewNumber}`)
    reviewNumbers.add(entry.reviewNumber)
  }
}
console.log(`${ids.size} tracked items, ${Object.keys(implementation).length} with implementation evidence`)
