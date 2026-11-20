import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'))
const catalog = await readJson('../catalog/parity.json')
const implementation = await readJson('../catalog/implementation.json')
const manifest = await readJson('../package.json')
const nativeManifest = await readJson('../packages/native/package.json')
const nativeExports = await readFile(new URL('../packages/native/src/index.ts', import.meta.url), 'utf8')
const nativeNumbers = await readFile(new URL('../apps/native-demo/src/review-items.ts', import.meta.url), 'utf8')
const isNative = id => /^NP?\./.test(id)
const nativeReview = new Map([...nativeNumbers.matchAll(/id: '(NP?\.[^']+)', number: '(\d+)'/g)].map(([, id, number]) => [id, number]))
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
  const componentSource = entry.componentSource ?? `src/components/${entry.component}.vue`
  await access(new URL(`../${componentSource}`, import.meta.url))
  if (entry.moduleSource) await access(new URL(`../${entry.moduleSource}`, import.meta.url))
  const subpath = catalog.packageExports.find(item => item.track === 'web' && item.id === id)?.name
  if (subpath) {
    const declaration = (entry.moduleSource ?? componentSource).replace(/^src\//, './dist/').replace(/\.ts$/, '') + '.d.ts'
    assert.equal(manifest.exports[subpath]?.types, declaration, subpath)
  }
  if (entry.review) {
    assert(/^\d{3,}$/.test(entry.reviewNumber), `Missing review number for ${id}`)
    assert(!reviewNumbers.has(entry.reviewNumber), `Duplicate review number ${entry.reviewNumber}`)
    reviewNumbers.add(entry.reviewNumber)
  }
  if (isNative(id)) {
    assert(nativeExports.includes(`default as ${entry.component} }`), `Missing Native public export for ${id}`)
    assert.equal(nativeReview.get(id), entry.reviewNumber, `Native review number for ${id}`)
    assert.equal(entry.verification, 'native-bundle', `Missing Native build evidence for ${id}`)
    const scene = await readFile(new URL(`../${entry.review}`, import.meta.url), 'utf8')
    assert(scene.includes(`id === '${id}'`), `Missing Native review scene for ${id}`)
    const nativeSubpath = catalog.packageExports.find(item => item.track === 'native' && item.id === id)?.name
    if (nativeSubpath) {
      const declaration = (entry.moduleSource ?? componentSource).replace(/^packages\/native\/src\//, './dist/').replace(/\.ts$/, '') + '.d.ts'
      assert.equal(nativeManifest.exports[nativeSubpath]?.types, declaration, nativeSubpath)
    }
  }
}
assert.equal(nativeReview.size, Object.keys(implementation).filter(isNative).length)
console.log(`${ids.size} tracked items, ${Object.keys(implementation).length} with implementation evidence`)
