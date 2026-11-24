// Imports the Astryx template icon packs as Vue-renderable drawing data.
import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const [source, assets] = process.argv.slice(2)
if (!source || !assets) throw new Error('Pass the Astryx checkout and the directory with heroicons and lucide-static.')
const shapeName = name => name.replace(/Icon$/, '').replace(/(?<!^)[A-Z]/g, letter => '-' + letter).toLowerCase()
const read = path => readFile(path, 'utf8')
const packs = {
  outline: ['index.js', '24/outline', 24, 1.5],
  '24-solid': ['24/solid/index.js', '24/solid', 24, 0],
  '20-solid': ['20/solid/index.js', '20/solid', 20, 0],
  '16-solid': ['16/solid/index.js', '16/solid', 16, 0],
  lucide: ['lucide/index.js', undefined, 24, 2],
}
for (const [name, [exportsFile, directory, size, stroke]] of Object.entries(packs)) {
  const exports = await read(join(source, 'packages/template-icons', exportsFile))
  const root = directory ? join(assets, 'heroicons', directory) : join(assets, 'lucide-static/icons')
  const lookup = name => name.toLowerCase().replace(/[^a-z0-9]/g, '')
  const files = new Map((await readdir(root)).filter(file => file.endsWith('.svg')).map(file => [lookup(file.slice(0, -4)), file]))
  const icons = {}
  const aliases = {}
  async function artwork(filename) {
    const svg = await read(join(root, filename))
    return Array.from(svg.matchAll(/<(circle|ellipse|line|path|polygon|polyline|rect) ([^>]+)\/>/g),
      ([, tag, attributes]) => [tag, Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]))])
  }
  for (const [, upstream, semantic] of exports.matchAll(/export \{(\w+) as (\w+)\}/g)) {
    const sourceName = shapeName(upstream)
    const name = shapeName(semantic)
    const filename = files.get(lookup(sourceName))
    if (!filename) throw new Error('Missing icon ' + upstream + ' for ' + name)
    icons[name] = await artwork(filename)
    if (sourceName !== name) aliases[sourceName] ??= name
  }
  const supplemental = {
    outline: ['banknotes', 'bars-3-bottom-left', 'cube', 'hand-thumb-up', 'pause', 'rectangle-group', 'shield-check'],
    lucide: ['share-2', 'square-pen'],
  }
  for (const asset of supplemental[name] ?? []) {
    if (!icons[asset] && !aliases[asset]) icons[asset] = await artwork(files.get(lookup(asset)))
  }
  if (!Object.keys(icons).length) throw new Error('No template icons in ' + exportsFile)
  await writeFile(new URL('../src/icons/template-' + name + '.json', import.meta.url), JSON.stringify({ size, stroke, aliases, icons }) + '\n')
}
await copyFile(join(assets, 'heroicons/LICENSE'), new URL('../LICENSES/Heroicons-MIT.txt', import.meta.url))

const definitionsRoot = join(source, 'packages/cli/assets/icons/definitions')
const definitions = await Promise.all((await readdir(definitionsRoot)).filter(name => name.endsWith('.doc.mjs')).sort().map(async file => {
  const { default: doc } = await import(pathToFileURL(join(definitionsRoot, file)).href)
  return [shapeName(doc.name), { name: doc.name, description: doc.description, group: doc.group, words: doc.words }]
}))
await writeFile(new URL('../src/icons/astryx-definitions.json', import.meta.url), JSON.stringify(Object.fromEntries(definitions), null, 2) + '\n')
