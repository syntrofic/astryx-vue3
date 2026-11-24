// Imports the shared Astryx theme icon registry and its Lucide drawing data.
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

if (!process.argv[2]) throw new Error('Pass the unpacked Astryx theme-neutral and lucide-static directory.')
const input = resolve(process.argv[2])
const lucide = join(input, 'lucide-static')
const root = new URL('../', import.meta.url)
const source = await readFile(join(input, 'theme-neutral/src/icons.tsx'), 'utf8')
const codepoints = JSON.parse(await readFile(join(lucide, 'font/codepoints.json'), 'utf8'))
const kebab = name => name.replace(/(?<!^)[A-Z]/g, letter => '-' + letter).toLowerCase()
const icons = {}
const glyphs = {}
for (const [, name, component] of source.matchAll(/^  (\w+): <(\w+) \{\.\.\.iconProps\} \/>,/gm)) {
  const shape = kebab(component)
  const svg = await readFile(join(lucide, 'icons', shape + '.svg'), 'utf8')
  const parts = Array.from(svg.matchAll(/<(circle|ellipse|line|path|polygon|polyline|rect) ([^>]+)\/>/g),
    ([, tag, attributes]) => [tag, Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]))])
  const codepoint = codepoints[shape]
  if (!parts.length || !Number.isSafeInteger(codepoint)) throw new Error('Missing Lucide icon ' + shape)
  icons[kebab(name)] = parts
  glyphs[kebab(name)] = String.fromCodePoint(codepoint)
}
if (!Object.hasOwn(icons, 'close')) throw new Error('Astryx icon registry was not found.')
await writeFile(new URL('src/icons/astryx.ts', root), `// Astryx theme registry, copyright (c) Meta Platforms, Inc. (MIT).
// Lucide 1.66.0 geometry, see LICENSES/Lucide-ISC.txt.
export type AstryxIconNode = readonly [tag: string, attributes: Readonly<Record<string, string>>]
export const astryxIcons: Readonly<Record<string, readonly AstryxIconNode[]>> = {
${Object.entries(icons).map(([name, parts]) => `  '${name}': ${JSON.stringify(parts)},`).join('\n')}
}

const compatibleNames: Readonly<Record<string, string>> = {
  chevron: 'chevron-right', filter: 'funnel', more: 'more-horizontal',
}
export function astryxIconName(name: string) {
  const key = name.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase())
  return Object.hasOwn(compatibleNames, key) ? compatibleNames[key] : key
}
export function getAstryxIcon(name: string) {
  const key = astryxIconName(name)
  return Object.hasOwn(astryxIcons, key) ? astryxIcons[key] : undefined
}
`)
await writeFile(new URL('packages/native/src/astryx-icon-glyphs.ts', root), `// Astryx theme icon names mapped to the Lucide 1.66.0 font.
export const astryxGlyphs: Readonly<Record<string, string>> = {
${Object.entries(glyphs).map(([name, glyph]) => `  '${name}': '\\u${glyph.codePointAt(0).toString(16)}',`).join('\n')}
}
`)
await copyFile(join(lucide, 'LICENSE'), new URL('LICENSES/Lucide-ISC.txt', root))
await copyFile(join(lucide, 'LICENSE'), new URL('packages/native/fonts/Lucide-ISC.txt', root))
