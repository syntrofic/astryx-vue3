import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'

const source = resolve(process.argv[2] ?? '/private/tmp/syntrofic-astryx.uhsUlU')
const names = ['core', 'cli', 'build', 'charts', 'lab', 'richtext']
const entries = []
for (const slug of names) {
  const sourceText = readFileSync(join(source, 'packages', slug, 'CHANGELOG.md'), 'utf8').replace(/^#\s+[^\n]+\n+/, '')
  const heading = /^#\s+(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\s*$/gm
  const matches = [...sourceText.matchAll(heading)]
  const releases = matches.map((match, index) => {
    const start = match.index + match[0].length
    const end = matches[index + 1]?.index ?? sourceText.length
    const body = sourceText.slice(start, end).replace(/^\s*---\s*$/gm, '').trim()
    return { version: match[1], markdown: body || '_No changes in this release._' }
  })
  if (releases.length) entries.push({ slug, name: `@astryxdesign/${slug}`, releases })
}
writeFileSync(new URL('./astryx-changelog-data.json', import.meta.url), JSON.stringify({ source: 'Astryx changelogs in the pinned repository', releasesPerPage: 5, entries }, null, 2) + '\n')
