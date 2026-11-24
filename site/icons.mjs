import { readFileSync } from 'node:fs'
import { getSyntroficIcon, syntroficIconViewBox } from '../src/icons/artwork.ts'
import { astryxIcons, getAstryxIcon } from '../src/icons/astryx.ts'

const packIds = ['outline', '24-solid', '20-solid', '16-solid', 'lucide']
const definitions = JSON.parse(readFileSync(new URL('../src/icons/astryx-definitions.json', import.meta.url), 'utf8'))
const packs = Object.fromEntries(packIds.map(id => [
  id, JSON.parse(readFileSync(new URL('../src/icons/template-' + id + '.json', import.meta.url), 'utf8')),
]))
const shellNames = {
  chevron: 'chevron-right', message: 'conversation', spark: 'sparkles', image: 'image', cube: 'package',
  form: 'clipboard', table: 'table', menu: 'menu', palette: 'palette', external: 'external-link', github: 'github',
}
function draw(nodes, stroke) {
  const shapes = nodes.map(([tag, attrs]) => `<${tag}${Object.entries(attrs).map(([key, value]) => ` ${key}="${value}"`).join('')}/>`).join('')
  return stroke ? `<g fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${shapes}</g>`
    : `<g fill="currentColor">${shapes}</g>`
}
function svg(body, viewBox, attributes) {
  return `<svg viewBox="${viewBox}" ${attributes}>${body}</svg>`
}
export function icon(name) {
  const semantic = getAstryxIcon(name)
  if (semantic) return svg(draw(semantic, 2), syntroficIconViewBox, 'aria-hidden="true" focusable="false"')
  const candidate = shellNames[name] ?? name
  const template = packIds.map(id => packs[id]).find(pack => Object.hasOwn(pack.icons, candidate))
  if (template) return svg(draw(template.icons[candidate], template.stroke), '0 0 ' + template.size + ' ' + template.size, 'aria-hidden="true" focusable="false"')
  const definition = getSyntroficIcon(name)
  if (!definition) throw new Error('Unknown site icon ' + name)
  return svg(`<path fill="currentColor" d="${definition.path}"/>`, syntroficIconViewBox, 'aria-hidden="true" focusable="false"')
}

export const iconFamilies = ['semantic', ...packIds]
export const iconEntries = [
  ...Object.entries(astryxIcons).map(([name, nodes]) => ({ id: 'semantic/' + name, name, group: 'semantic',
    symbol: name, nodes, size: 24, stroke: 2 })),
  ...packIds.flatMap(group => Object.entries(packs[group].icons).map(([name, nodes]) => ({
    id: group + '/' + name, name, group, symbol: 'template:' + (group === 'outline' ? '' : group + ':') + name,
    nodes, size: packs[group].size, stroke: packs[group].stroke,
  }))),
].map(entry => ({ ...entry, definition: definitions[entry.name] }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en') || iconFamilies.indexOf(a.group) - iconFamilies.indexOf(b.group))

export function iconEntryMarkup(entry) {
  return svg(draw(entry.nodes, entry.stroke), '0 0 ' + entry.size + ' ' + entry.size, 'aria-hidden="true" focusable="false"')
}
export const iconDownloads = iconEntries.map(entry => [
  '/icons/svg/' + entry.id + '.svg',
  svg(draw(entry.nodes, entry.stroke), '0 0 ' + entry.size + ' ' + entry.size,
    'xmlns="http://www.w3.org/2000/svg" width="' + entry.size + '" height="' + entry.size + '"') + '\n',
])
