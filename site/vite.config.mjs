import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { renderPage, routes, sitemap, searchIndex } from './pages.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
const outDir = fileURLToPath(new URL('../dist-site/', import.meta.url))

function staticPages() {
  return {
    name: 'syntrofic-static-pages',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname
        if (path === '/search-index.json') {
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          return response.end(searchIndex)
        }
        const route = path.endsWith('/') ? path : path + '/'
        if (!routes.has(route) && !path.startsWith('/docs/') && !path.startsWith('/templates/')) return next()
        const template = await readFile(join(root, 'index.html'), 'utf8')
        response.statusCode = routes.has(route) ? 200 : 404
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.end(await server.transformIndexHtml(path, renderPage(template, route)))
      })
    },
    async closeBundle() {
      if (this.environment.name !== 'client') return
      const template = await readFile(join(outDir, 'index.html'), 'utf8')
      await Promise.all([...routes.keys(), '/404.html'].map(async route => {
        const file = join(outDir, route, route.endsWith('/') ? 'index.html' : '')
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, renderPage(template, route))
      }))
      await writeFile(join(outDir, 'search-index.json'), searchIndex)
      await writeFile(join(outDir, 'sitemap.xml'), sitemap)
      await cp(new URL('../LICENSES/', import.meta.url), join(outDir, 'licenses'), { recursive: true })
    },
  }
}

export default defineConfig({
  root,
  plugins: [vue(), staticPages()],
  build: { outDir, emptyOutDir: true },
})
