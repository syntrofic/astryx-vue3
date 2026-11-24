import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import MarkdownIt from 'markdown-it'

// 只向本机专用预览实例导入，主题 ZIP 本身不带公司内容、账号或数据库。
const origin = 'http://127.0.0.1:8090'
const consoleApi = '/apis/api.console.halo.run/v1alpha1'
const contentApi = '/apis/content.halo.run/v1alpha1'
const themeApi = consoleApi + '/themes'
const themeName = 'theme-syntrofic'
const path = name => new URL(name, import.meta.url)
const local = path('./.preview/')
const credentials = path('./.preview/admin.json')
const done = path('./.preview/content-ready')
const themeOnly = process.argv.includes('--theme-only')
const edition = '3'
const previousEdition = existsSync(done) ? (await readFile(done, 'utf8')).trim() : ''
const markdown = new MarkdownIt()

await mkdir(local, { recursive: true, mode: 0o700 })
if (!existsSync(credentials)) {
  const admin = { username: 'syntrofic', password: randomBytes(20).toString('hex') }
  await writeFile(credentials, JSON.stringify(admin, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
}
const admin = JSON.parse(await readFile(credentials, 'utf8'))
const auth = 'Basic ' + Buffer.from(admin.username + ':' + admin.password).toString('base64')

async function request(endpoint, { method = 'GET', body, missing = false, contentType = 'application/json' } = {}) {
  const headers = { Accept: 'application/json' }
  headers.Authorization = auth
  const multipart = body instanceof FormData
  if (body !== undefined && !multipart) headers['Content-Type'] = contentType
  const response = await fetch(origin + endpoint, {
    method, headers, redirect: 'error', body: multipart ? body : JSON.stringify(body),
  })
  if (missing && response.status === 404) return null
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}))
    throw new Error(`${method} ${endpoint} · HTTP ${response.status} · ${problem.detail || problem.title || ''}`)
  }
  const text = await response.text()
  return text ? JSON.parse(text) : null
}

if (!existsSync(path('./.preview/setup-ready'))) {
  const setup = await fetch(origin + '/system/setup', { headers: { Accept: 'text/html' }, redirect: 'manual' })
  const document = await setup.text()
  const csrf = document.match(/name="_csrf" value="([^"]+)"/)?.[1]
  if (!csrf) throw new Error('本机预览未处于首次初始化页面。')
  const cookie = setup.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  const response = await fetch(origin + '/system/setup', {
    method: 'POST', redirect: 'manual', headers: { Accept: 'text/html', Cookie: cookie },
    body: new URLSearchParams({ ...admin, _csrf: csrf, siteTitle: '联觉律动', email: 'preview@localhost.invalid', externalUrl: origin, language: 'zh-CN' }),
  })
  if (![302,303].includes(response.status)) throw new Error('本地 Halo 初始化返回 HTTP ' + response.status)
  await writeFile(path('./.preview/setup-ready'), '')
}

const installed = await request('/apis/theme.halo.run/v1alpha1/themes/' + themeName, { missing: true })
if (!installed || themeOnly || previousEdition !== edition) {
  const form = new FormData()
  form.append('file', new Blob([await readFile(path('./dist/theme-syntrofic.zip'))], { type: 'application/zip' }), themeName + '.zip')
  await request(installed ? themeApi + '/' + themeName + '/upgrade' : themeApi + '/install', { method: 'POST', body: form })
}
if (themeOnly || previousEdition === edition) {
  console.log(themeOnly ? '本机主题文件已更新。' : '本机预览已初始化，后台编辑已保留。')
  process.exit(0)
}

const catalog = JSON.parse(await readFile(path('./content/catalog.json'), 'utf8'))
const id = slug => 'syntrofic-' + slug
const userPath = '/api/v1alpha1/users/' + encodeURIComponent(admin.username)
const profile = await request(userPath)
if (profile.spec.displayName === 'Administrator') await request(userPath, {
  method: 'PATCH', contentType: 'application/json-patch+json', body: [{ op: 'replace', path: '/spec/displayName', value: '联觉律动' }],
})
const seoPath = '/apis/console.api.halo.run/v1alpha1/systemconfigs/seo'
const seo = await request(seoPath)
if (!seo.description) await request(seoPath, { method: 'PUT', body: { ...seo, description: catalog.description } })
// 在新建的专用预览中收起 Halo 的示例文章和占用 /about 的示例页。
for (const [collection, slug, title] of [['posts', 'hello-halo', 'Hello Halo'], ['singlepages', 'about', '关于']]) {
  const records = await request(contentApi + '/' + collection)
  const sample = records.items.find(item => item.spec.slug === slug && item.spec.title === title
    && /^[0-9a-f-]{36}$/.test(item.metadata.name))
  if (!sample?.spec.publish) continue
  const endpoint = '/' + collection + '/' + sample.metadata.name
  if (collection === 'posts') await request(consoleApi + endpoint + '/unpublish', { method: 'PUT' })
  else await request(contentApi + endpoint, { method: 'PUT', body: { ...sample, spec: { ...sample.spec, publish: false } } })
}

async function ensureResource(endpoint, resource) {
  const path = endpoint + '/' + resource.metadata.name
  const previous = await request(path, { missing: true })
  if (!previous) {
    await request(endpoint, { method: 'POST', body: resource })
  } else if (resource.kind === 'MenuItem' && previous.spec.priority !== resource.spec.priority) {
    await request(path, { method: 'PUT', body: { ...previous, spec: { ...previous.spec, priority: resource.spec.priority } } })
  }
}

for (const [index, category] of catalog.categories.entries()) {
  await ensureResource(contentApi + '/categories', {
    apiVersion: 'content.halo.run/v1alpha1', kind: 'Category', metadata: { name: id(category.slug) },
    spec: { displayName: category.title, slug: category.slug, description: category.description, priority: index },
  })
}
for (const tag of catalog.tags) {
  await ensureResource(contentApi + '/tags', {
    apiVersion: 'content.halo.run/v1alpha1', kind: 'Tag', metadata: { name: id(tag.slug) },
    spec: { displayName: tag.title, slug: tag.slug },
  })
}

async function publish(entry, index, isPage) {
  const name = id(entry.slug)
  const collection = isPage ? '/singlepages' : '/posts'
  const endpoint = contentApi + collection + '/' + name
  const existing = await request(endpoint, { missing: true })
  const tags = (catalog.postTags[entry.slug] || []).map(id)
  if (!existing) {
    const html = markdown.render(await readFile(path('./content/' + entry.slug + '.md'), 'utf8'))
    const resource = {
      apiVersion: 'content.halo.run/v1alpha1', kind: isPage ? 'SinglePage' : 'Post',
      metadata: { name, annotations: { 'syntrofic.com/preview-edition': edition } },
      spec: { title: entry.title, slug: entry.slug, deleted: false, publish: false, pinned: false, allowComment: false,
        priority: entry.priority ?? 100 - index, visible: 'PUBLIC', excerpt: { autoGenerate: !entry.excerpt, raw: entry.excerpt || '' } },
    }
    if (!isPage) Object.assign(resource.spec, { categories: [id(entry.category)], tags })
    if (entry.date) resource.spec.publishTime = entry.date
    await request(consoleApi + collection, { method: 'POST', body: {
      [isPage ? 'page' : 'post']: resource, content: { raw: html, rawType: 'HTML', content: html },
    } })
  } else if (!isPage && tags.length && !existing.spec.tags?.length) {
    await request(endpoint, { method: 'PATCH', contentType: 'application/json-patch+json', body: [{ op: 'add', path: '/spec/tags', value: tags }] })
  }
  const pending = !existing || (!existing.spec.publish && (!previousEdition || existing.metadata.annotations?.['syntrofic.com/preview-edition'] === edition))
  if (pending) await request(consoleApi + collection + '/' + name + '/publish', { method: 'PUT' })
}
for (const [index, post] of catalog.posts.entries()) await publish(post, index, false)
for (const [index, page] of catalog.pages.entries()) await publish(page, index, true)

const menuName = id('navigation')
await ensureResource('/api/v1alpha1/menus', {
  apiVersion: 'v1alpha1', kind: 'Menu', metadata: { name: menuName }, spec: { displayName: '官网导航' },
})
const nav = [
  ...catalog.categories.map(item => ({ ...item, kind: 'Category' })),
  ...catalog.pages.map(item => ({ ...item, kind: 'SinglePage', parent: item.slug === 'about' ? undefined : 'about' })),
  ...catalog.posts.filter(item => ['products', 'resources'].includes(item.category)).map(item => ({ ...item, kind: 'Post', parent: item.category })),
  ...catalog.tags.map(item => ({ ...item, kind: 'Tag', parent: 'research' })),
]
for (const [index, item] of nav.entries()) {
  await ensureResource('/api/v1alpha1/menuitems', {
    apiVersion: 'v1alpha1', kind: 'MenuItem', metadata: { name: id('menu-' + item.slug) },
    spec: { menuName, parent: item.parent ? id('menu-' + item.parent) : undefined, priority: index, displayName: item.title, target: '_self',
      targetRef: { group: 'content.halo.run', version: 'v1alpha1', kind: item.kind, name: id(item.slug) } },
  })
}
const menuConfig = '/apis/console.api.halo.run/v1alpha1/systemconfigs/menu'
const menu = await request(menuConfig)
if (!previousEdition || !menu.primary) await request(menuConfig, { method: 'PUT', body: { ...menu, primary: menuName } })

const configEndpoint = themeApi + '/' + themeName + '/json-config'
const config = await request(configEndpoint)
await request(configEndpoint, { method: 'PUT', body: {
  ...config, home: {
    products: id('products'), journal: id('research'), news: id('news'), about: id('about'),
    ...config?.home, resources: config?.home?.resources || id('resources'), vision: config?.home?.vision || id('vision'),
    topics: config?.home?.topics?.length ? config.home.topics : catalog.tags.map(tag => id(tag.slug)),
  },
  company: { ...config?.company, appearance: previousEdition ? config?.company?.appearance || 'light' : 'light' },
} })
await request(themeApi + '/' + themeName + '/activation', { method: 'PUT' })
await writeFile(done, edition + '\n')
console.log('本地官网已就绪。' + origin)
