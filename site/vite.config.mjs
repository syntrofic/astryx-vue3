import { readFileSync } from 'node:fs'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { Features } from 'lightningcss'
import { build, defineConfig } from 'vite'
import { reducedMotionCss } from '../scripts/reduced-motion-css.mjs'
import { blogFeed, blogIndex, englishBlogFeed, englishBlogIndex, englishSearchIndex, renderPage, routes, sitemap, searchIndex } from './pages.mjs'
import { retryImports } from './retry-imports.mjs'
import { iconDownloads } from './icons.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
const outDir = fileURLToPath(new URL('../dist-site/', import.meta.url))
const playgroundFrame = join(root, 'playground', 'frame.html')
const generated = new Map([
  ['/search-index.json', searchIndex], ['/en/search-index.json', englishSearchIndex],
  ['/blog/feed.json', blogIndex], ['/en/blog/feed.json', englishBlogIndex],
  ['/blog/feed.xml', blogFeed], ['/en/blog/feed.xml', englishBlogFeed],
  ['/design-rules.md', readFileSync(new URL('./guides/design-rules.md', import.meta.url), 'utf8')],
  ['/en/design-rules.md', readFileSync(new URL('./guides/en/design-rules.md', import.meta.url), 'utf8')],
  ['/sitemap.xml', sitemap],
  ...iconDownloads,
])

function playgroundRunner(write) {
  const previewStyles = {
    name: 'syntrofic-playground-preview-styles',
    enforce: 'pre',
    transform(source, id) {
      if (id.endsWith('/src/styles/index.css')) {
        // The sandbox bundles fonts as data URLs. Use platform CJK glyphs
        // inside the frame so its first render does not fetch every subset.
        return source.replace("@import '@fontsource-variable/noto-sans-sc';", '')
      }
    },
  }
  return build({
    configFile: false, root, plugins: [previewStyles, vue()],
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
    css: { lightningcss: { exclude: Features.DirSelector }, postcss: { plugins: [reducedMotionCss()] } },
    build: {
      write, outDir, emptyOutDir: false, copyPublicDir: false, target: 'es2022',
      lib: {
        entry: join(root, 'playground', 'runner.ts'),
        name: 'SyntroficPlayground', formats: ['iife'],
        fileName: () => 'playground-runner.js', cssFileName: 'playground-runner',
      },
      rolldownOptions: { output: { codeSplitting: false } },
      ...(write && { license: { fileName: 'licenses/playground-bundle.md' } }),
    },
  })
}

function staticPages() {
  let hasOutput = false
  return {
    name: 'syntrofic-static-pages',
    writeBundle() {
      if (this.environment.name === 'client') hasOutput = true
    },
    configureServer(server) {
      let runner
      server.middlewares.use(async (request, response, next) => {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname
        if (path === '/playground/frame.html') {
          response.setHeader('Content-Type', 'text/html; charset=utf-8')
          return response.end(await readFile(playgroundFrame, 'utf8'))
        }
        if (path === '/playground-runner.js' || path === '/playground-runner.css') {
          try {
            runner ??= playgroundRunner(false)
            const outputs = await runner
            const file = [outputs].flat().flatMap(bundle => bundle.output).find(file => '/' + file.fileName === path)
            if (!file) return next()
            response.setHeader('Content-Type', path.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8')
            return response.end(file.type === 'asset' ? file.source : file.code)
          } catch (error) {
            runner = undefined
            return next(error)
          }
        }
        if (generated.has(path)) {
          const contentType = path.endsWith('.svg') ? 'image/svg+xml' : path.endsWith('.md') ? 'text/markdown' : path.endsWith('.xml') ? 'application/xml' : 'application/json'
          response.setHeader('Content-Type', contentType + '; charset=utf-8')
          return response.end(generated.get(path))
        }
        const route = path.endsWith('/') ? path : path + '/'
        if (!routes.has(route) && !/^\/(?:en\/|docs\/|templates\/|icons\/)/.test(path)) return next()
        const template = await readFile(join(root, 'index.html'), 'utf8')
        response.statusCode = routes.has(route) ? 200 : 404
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.end(await server.transformIndexHtml(path, renderPage(template, route)))
      })
    },
    async closeBundle() {
      if (!hasOutput || this.environment.name !== 'client') return
      const template = await readFile(join(outDir, 'index.html'), 'utf8')
      if (!template.includes('<!-- site-head -->') || !template.includes('<!-- site-body -->')) {
        throw new Error('The built site template is missing its page markers')
      }
      await Promise.all([...routes.keys(), '/404.html'].map(async route => {
        const file = join(outDir, route, route.endsWith('/') ? 'index.html' : '')
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, renderPage(template, route))
      }))
      await Promise.all([...generated].map(async ([path, source]) => {
        const file = join(outDir, path)
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, source)
      }))
      await Promise.all([
        cp(new URL('../LICENSES/', import.meta.url), join(outDir, 'licenses'), { recursive: true }),
        cp(join(root, 'public', 'astryx-assets'), join(outDir, 'astryx-assets'), { recursive: true }),
        cp(join(root, 'public', 'robots.txt'), join(outDir, 'robots.txt')),
        cp(playgroundFrame, join(outDir, 'playground', 'frame.html')),
        playgroundRunner(true),
      ])
    },
  }
}

export default defineConfig({
  root,
  plugins: [vue(), retryImports(root), staticPages()],
  css: { lightningcss: { exclude: Features.DirSelector }, postcss: { plugins: [reducedMotionCss()] } },
  build: {
    outDir, emptyOutDir: true, copyPublicDir: false, license: { fileName: 'licenses/bundled.md' },
    rolldownOptions: { output: { codeSplitting: { groups: [
      // Preview components share Vue DOM helpers without depending on the recoverable bootstrap chunk.
      { name: 'site-vue-dom', test: /\/@vue\/runtime-dom\//, includeDependenciesRecursively: false },
    ] } } },
  },
})
