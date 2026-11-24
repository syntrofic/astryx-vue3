import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'

const webScene = `<script setup lang="ts">
import { SButton, SCard, SHeading, SStack, SText } from '@syntrofic/ui'
</script>
<template>
  <main data-sy-theme="system" style="padding:var(--sy-space-6)">
    <SCard :max-width="480" elevation="low">
      <SStack direction="vertical" :gap="12" align="start">
        <SHeading :level="1">Hello from Syntrofic UI</SHeading>
        <SText>An Astryx starter for Vue.</SText>
        <SButton label="Try me" variant="primary" />
      </SStack>
    </SCard>
  </main>
</template>
`
const nativeScene = `<script setup lang="ts">
import { SNativeButton, SNativeCard, SNativeHeading, SNativeProvider, SNativeText } from '@syntrofic/ui-native'
</script>
<template>
  <Page>
    <ActionBar title="Syntrofic UI" />
    <SNativeProvider>
      <StackLayout padding="24">
        <SNativeCard :padding="16">
          <SNativeHeading text="Hello from Syntrofic UI" :level="1" />
          <SNativeText text="An Astryx starter for NativeScript-Vue." marginTop="12" />
          <SNativeButton label="Try me" variant="primary" marginTop="12" horizontalAlignment="left" />
        </SNativeCard>
      </StackLayout>
    </SNativeProvider>
  </Page>
</template>
`
const nativeFiles = [
  'App_Resources/Android/src/main/AndroidManifest.xml',
  'App_Resources/Android/src/main/res/values/syntrofic-theme.xml',
  'App_Resources/iOS/Info.plist',
  'App_Resources/iOS/LaunchScreen.storyboard',
  'webpack.config.js',
  'tsconfig.json',
  'vue-shim.d.ts',
]
const starter = Object.fromEntries(await Promise.all(nativeFiles.map(async file => [
  file === 'vue-shim.d.ts' ? 'src/vue-shim.d.ts' : file,
  await readFile(new URL('./native-starter/' + file, import.meta.url), 'utf8'),
])))
export function scaffold(type, name, source) {
  const native = type === 'native'
  const nuxt = type === 'nuxt'
  const manifest = {
    name, private: true, ...(native ? {} : { type: 'module' }), scripts: native ? { android: 'ns run android', ios: 'ns run ios', 'bundle:android': 'webpack --env android --env production' }
      : nuxt ? { dev: 'nuxt dev', build: 'nuxt build' } : { dev: 'vite', build: 'vite build' },
    dependencies: native ? { '@syntrofic/ui-native': source, '@nativescript/core': '^9.1.0', 'nativescript-vue': '^3.1.3' }
      : { '@syntrofic/ui': source, vue: '^3.5.0', ...(nuxt ? { nuxt: '^4.0.0' } : {}) },
    devDependencies: native ? { nativescript: '^9.1.0', '@nativescript/webpack': '5.0.41', webpack: '5.112.2', 'webpack-cli': '6.0.1', typescript: '^5.9.0' }
      : { typescript: '^5.9.0', ...(!nuxt && { vite: '^8.0.0', '@vitejs/plugin-vue': '^6.0.0' }) },
  }
  const packageJson = JSON.stringify(manifest, null, 2) + '\n'
  if (native) return {
    ...starter,
    'package.json': JSON.stringify({ ...manifest, main: 'src/main.ts' }, null, 2) + '\n',
    'src/App.vue': nativeScene, 'src/main.ts': "import { createApp } from 'nativescript-vue'\nimport App from './App.vue'\ncreateApp(App).start()\n",
    'nativescript.config.ts': "export default { id: 'org.syntrofic.starter', appPath: 'src', appResourcesPath: 'App_Resources' }\n",
  }
  if (nuxt) return { 'package.json': packageJson, 'app/app.vue': webScene,
    'nuxt.config.ts': "export default defineNuxtConfig({ css: ['@syntrofic/ui/style.css'], build: { transpile: ['@syntrofic/ui'] } })\n" }
  return { 'package.json': packageJson, 'src/App.vue': webScene,
    'src/main.ts': "import { createApp } from 'vue'\nimport '@syntrofic/ui/style.css'\nimport App from './App.vue'\ncreateApp(App).mount('#app')\n",
    'index.html': '<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="app"></div><script type="module" src="/src/main.ts"></script></html>\n',
    'vite.config.ts': "import vue from '@vitejs/plugin-vue'\nimport { defineConfig } from 'vite'\nexport default defineConfig({ plugins: [vue()] })\n",
  }
}

export async function emitFiles(directory, files, overwrite = false) {
  const mapped = Object.entries(files).map(([key, value]) => [resolve(directory, key), value])
  if (!overwrite) {
    for (const [file] of mapped) {
      let existing = true
      try { await access(file) } catch (error) { if (error.code === 'ENOENT') existing = false; else throw error }
      if (existing) throw new Error('File already exists: ' + file)
    }
  }
  for (const [file, content] of mapped) {
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, content, { flag: overwrite ? 'w' : 'wx' })
  }
}
