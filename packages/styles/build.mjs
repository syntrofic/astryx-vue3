import { mkdir, readFile, writeFile } from 'node:fs/promises'
const source = new URL('../../src/styles/', import.meta.url)
const output = new URL('./dist/', import.meta.url)
const pieces = new URL('components/', output)
const input = await readFile(new URL('index.css', source), 'utf8')
const entries = [...input.matchAll(/@import '\.\/([\w.-]+\.css)';/g)].map(match => match[1])
if (!entries.length) throw new Error('CSS entry list is empty')
const styles = await Promise.all(entries.map(name => readFile(new URL(name, source), 'utf8')))
await mkdir(pieces, { recursive: true })
await Promise.all(styles.map((css, index) => writeFile(new URL(entries[index], pieces), css)))
await writeFile(new URL('style.css', output), styles.join('\n'))
await writeFile(new URL('tokens.css', output), styles[entries.indexOf('tokens.css')])
await writeFile(new URL('tailwind.css', output), `@import './tokens.css';
@theme inline {
  --color-sy-canvas: var(--sy-canvas);
  --color-sy-surface: var(--sy-surface);
  --color-sy-text: var(--sy-text);
  --color-sy-accent: var(--sy-accent);
  --color-sy-border: var(--sy-border);
  --font-sy: var(--sy-font);
  --radius-sy: var(--sy-radius-md);
}
`)
