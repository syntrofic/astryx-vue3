// Adapted from Astryx's Playground and template registry. Copyright (c) Meta Platforms, Inc. MIT.
import { standardTemplates } from './template-catalog.mjs'
import metadata from './astryx-doc-metadata.json'
import { templateDemoFiles } from './template-demos'

export const defaultPlaygroundSource = `<script setup lang="ts">
import { SButton, SCard, SHeading, SLayout, SLayoutContent, SLayoutFooter,
  SLayoutHeader, SStack, SText } from '@syntrofic/ui'
</script>

<template>
  <SCard :width="400" max-width="100%" :padding="0">
    <SLayout>
      <template #header>
        <SLayoutHeader has-divider>
          <SHeading :level="2">Welcome</SHeading>
        </SLayoutHeader>
      </template>
      <SLayoutContent>
        <SText type="body" color="secondary">
          Try out components in the code editor, open a ready-made template,
          and build your own theme in the theme editor — all in one place.
        </SText>
      </SLayoutContent>
      <template #footer>
        <SLayoutFooter has-divider>
          <SStack direction="horizontal" h-align="end">
            <SButton label="Get started" variant="primary" />
          </SStack>
        </SLayoutFooter>
      </template>
    </SLayout>
  </SCard>
</template>
`

const templates = metadata.templates as Record<string, { title: string; description: string }>
const files = import.meta.glob<string>('./*Template*.vue', { query: '?raw', import: 'default', eager: true })
export const playgroundTemplates = standardTemplates.map(({ id, name, description, island }) => ({
  id,
  label: templates[id]?.title ?? name,
  description: templates[id]?.description ?? description,
  source: files[templateDemoFiles[island]]
    ? `<!-- syntrofic-template: ${id} -->\n${files[templateDemoFiles[island]]}`
    : `<script setup lang="ts">
import Template from '@syntrofic/ui/templates/${id}'
</script>

<template>
  <Template />
</template>
`,
})).sort((a, b) => Number(b.id === 'theme-showcase') - Number(a.id === 'theme-showcase') || a.label.localeCompare(b.label, 'en'))
