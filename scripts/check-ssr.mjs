import assert from 'node:assert/strict'
import { readFile, access } from 'node:fs/promises'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { SButton, SDialog, SFocusGroup, SInput, SSelect, STable } from '../dist/index.js'

const app = createSSRApp({
  render: () => h('div', [
    h(SButton, null, () => '归档项目'),
    h(SFocusGroup, null, () => [
      h(SInput, { label: '查找' }),
      h(SSelect, { label: '分类', modelValue: 'design', options: [{ label: '设计', value: 'design' }] }),
    ]),
    h(SDialog, { title: '归档项目？', open: true }, { footer: () => h(SButton, null, () => '取消') }),
    h(STable, {
      label: '项目',
      rows: [{ id: 1, name: '品牌资源库' }],
      rowKey: row => row.id,
      columns: [{ key: 'name', label: '项目名称', value: row => row.name }],
    }),
  ]),
})
const markup = await renderToString(app)
assert.match(markup, /<button[^>]*>.*归档项目/)
assert.match(markup, /role="combobox"/)
assert.match(markup, /<table[^>]*>.*品牌资源库/)
assert.match(markup, /<dialog(?![^>]*\sopen[\s=>])/)
const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
for (const [path, conditions] of Object.entries(manifest.exports)) {
  if (path === '.' || typeof conditions === 'string') continue
  await access(new URL(`../${conditions.types}`, import.meta.url))
  const { default: component } = await import(`${manifest.name}${path.slice(1)}`)
  assert.equal(typeof component, 'object', path)
}
console.log('SSR rendered the library entry and resolved all component subpaths without browser globals')
