import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getSyntroficIcon, syntroficIconViewBox } from '../../src/icons/artwork.ts'

const root = fileURLToPath(new URL('.', import.meta.url))
const repo = fileURLToPath(new URL('../../', import.meta.url))
const output = join(root, 'dist')
await mkdir(output, { recursive: true })
const staging = await mkdtemp(join(tmpdir(), 'syntrofic-theme-'))
const theme = join(staging, 'theme-syntrofic')
const archive = join(output, 'theme-syntrofic.zip')
try {
  await cp(join(root, 'theme-syntrofic'), theme, { recursive: true })
  const ui = join(theme, 'templates/assets/ui')
  const licenses = join(theme, 'licenses')
  await mkdir(join(ui, 'files'), { recursive: true })
  await mkdir(licenses)
  for (const sheet of ['tokens.css', 'components.css']) {
    await cp(join(repo, 'src/styles', sheet), join(ui, sheet))
  }
  await cp(join(repo, 'LICENSE'), join(licenses, 'Syntrofic-UI.txt'))
  const sheets = []
  for (const family of ['arimo', 'noto-sans-sc']) {
    const font = join(repo, 'node_modules/@fontsource-variable', family)
    const css = await readFile(join(font, 'index.css'), 'utf8')
    sheets.push(css)
    const sources = [...new Set([...css.matchAll(/url\(\.\/files\/([^)]*)\)/g)].map(match => match[1]))]
    await Promise.all(sources.map(name => cp(join(font, 'files', name), join(ui, 'files', name))))
    await cp(join(font, 'LICENSE'), join(licenses, family + '.txt'))
  }
  await writeFile(join(ui, 'fonts.css'), sheets.join('\n'))
  const symbols = ['sun', 'image', 'arrow-right', 'arrow-down', 'chevron-down'].map(name =>
    `<symbol id="${name}" viewBox="${syntroficIconViewBox}"><path d="${getSyntroficIcon(name).path}"/></symbol>`)
  await writeFile(join(ui, 'icons.svg'), `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('')}</svg>`)
  const built = join(staging, 'theme-syntrofic.zip')
  execFileSync('zip', ['-q', '-r', built, 'theme.yaml', 'settings.yaml', 'templates', 'licenses'], { cwd: theme })
  // 先生成完整压缩包，再替换上一次的可安装版本。
  await cp(built, archive + '.new')
  await rename(archive + '.new', archive)
  console.log(archive)
} finally {
  await rm(staging, { recursive: true, force: true })
}
