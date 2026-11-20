import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('..', import.meta.url))
const source = fileURLToPath(new URL('../apps/native-demo/', import.meta.url))
const work = await mkdtemp(join(tmpdir(), 'syntrofic-native-consumer-'))
const consumer = join(work, 'consumer')

function pnpm(args, cwd) {
  const result = spawnSync('pnpm', args, { cwd, stdio: 'inherit' })
  if (result.error) throw result.error
  assert.equal(result.status, 0, `pnpm ${args.join(' ')} failed`)
}

async function nativeStateModule(file) {
  const source = await readFile(join(root, 'packages/native/src', file), 'utf8')
  const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

async function checkFormState() {
  const { normalizeOTP, nextChoiceState, otpSize } = await nativeStateModule('control-state.ts')
  assert.equal(normalizeOTP(' ０١-२ ٣٤５-99', 'numeric', 6), '012345')
  assert.equal(normalizeOTP('Ａ٠-٢Z', 'alphanumeric', 4), 'A02Z')
  assert.equal(normalizeOTP('A01', 'numeric', 2), '01')
  assert.equal(otpSize(Number.NaN), 6)
  assert.equal(nextChoiceState('mixed', 'checkbox'), true)
  assert.equal(nextChoiceState(true, 'switch'), false)
  assert.equal(nextChoiceState(true, 'radio'), true)
}

async function checkCollectionState() {
  const { activeCollectionItem, scrollEdges, tagRemovalTarget, toggleCollectionSelection } = await nativeStateModule('collection-state.ts')
  const items = [
    { id: 0, label: 'Summary' },
    { id: 1, label: 'Archive', disabled: true },
    { id: 2, label: 'Project' },
  ]
  assert.equal(activeCollectionItem(items, 1), items[0])
  assert.equal(activeCollectionItem(items, 2), items[2])
  assert.equal(activeCollectionItem([items[1]], undefined), undefined)
  assert.deepEqual(toggleCollectionSelection([0], 0, 'single', false), [0])
  assert.deepEqual(toggleCollectionSelection([0], '0', 'single', false), ['0'])
  assert.deepEqual(toggleCollectionSelection([0, 2], 0, 'multiple', false), [2])
  assert.deepEqual(toggleCollectionSelection([0], 2, 'none'), [0])
  assert.equal(tagRemovalTarget(items, 1, new Set()), items[2])
  assert.equal(tagRemovalTarget(items, 1, new Set([2])), items[0])
  assert.deepEqual(scrollEdges(0, 0, 20), { leading: 0, trailing: 0 })
  assert.deepEqual(scrollEdges(-10, 40, 20), { leading: 0, trailing: 1 })
  assert.deepEqual(scrollEdges(30, 40, 20), { leading: 1, trailing: 0.5 })
  assert.deepEqual(scrollEdges(50, 40, 20), { leading: 1, trailing: 0 })
}

try {
  await checkFormState()
  await checkCollectionState()
  await cp(source, consumer, {
    recursive: true,
    filter: path => !['dist', 'hooks', 'node_modules', 'platforms'].includes(basename(path)),
  })
  pnpm(['--filter', '@syntrofic/ui-native', 'pack', '--pack-destination', work], root)
  const archive = (await readdir(work)).find(file => file.endsWith('.tgz'))
  assert(archive, 'Native package tarball was not produced')
  const manifestPath = join(consumer, 'package.json')
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  manifest.dependencies['@syntrofic/ui-native'] = `file:../${archive}`
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2))
  pnpm(['install', '--ignore-scripts', '--prefer-offline'], consumer)
  pnpm(['typecheck'], consumer)

  const modules = join(consumer, 'node_modules/@syntrofic/ui-native')
  const packedManifest = JSON.parse(await readFile(join(modules, 'package.json'), 'utf8'))
  const javascript = await readFile(join(modules, packedManifest.exports['.'].import), 'utf8')
  assert.match(javascript, /from "nativescript-vue"/)
  assert.match(javascript, /from "@nativescript\/core"/)
  assert.doesNotMatch(javascript, /from "(?:vue|@vue\/runtime-dom)"/)
  assert.match(await readFile(join(modules, packedManifest.exports['./radio'].import), 'utf8'), / as default/)
  assert.match(await readFile(join(modules, packedManifest.exports['./radio'].types), 'utf8'), /SNativeRadio\.vue/)
  const themeModule = pathToFileURL(join(modules, packedManifest.exports['./theme'].import))
  const { createNativeTheme } = await import(themeModule)
  const light = createNativeTheme()
  const branded = createNativeTheme('dark', { accent: '#59907d' })
  assert.equal(light.colors.accent, '#425849')
  assert.equal(branded.colors.accent, '#59907d')
  assert.equal(branded.appearance, 'dark')
  assert.notEqual(light.colors.canvas, branded.colors.canvas)
  assert.equal(createNativeTheme('dark').colors.accent, '#a8bda9')
  assert.equal(light.motion.settle.length, 4)

  const entries = JSON.parse(await readFile(join(root, 'catalog/implementation.json'), 'utf8'))
  const reviewed = Object.entries(entries).filter(([id]) => id.startsWith('N.'))
  assert(reviewed.length > 0, 'No Native review entries are recorded')
  const vendor = []
  for (const platform of ['ios', 'android']) {
    pnpm([`bundle:${platform}`], consumer)
    const output = join(consumer, 'dist', platform)
    const bundle = await readFile(join(output, 'bundle.js'), 'utf8')
    for (const [id] of reviewed) assert(bundle.includes(id), `Missing ${id} in ${platform} demo`)
    vendor.push(await readFile(join(output, 'vendor.js')))
  }
  assert.notDeepEqual(vendor[0], vendor[1], 'NativeScript emitted identical platform bundles')
  console.log(`Packed Native components and bundled ${reviewed.length} scenes for iOS and Android.`)
} finally {
  await rm(work, { recursive: true, force: true })
}
