<script setup lang="ts">
import {computed, onMounted, ref, shallowRef} from 'vue';
import type {Component} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Text} from '@syntrofic/core/Text';
import {exampleAnchorId, stripCodeExampleCopyrightHeader, type AuthoredExample, type ComponentEntry} from '../../data/componentLibrary';
import {loadStoryGroup, normalizeStory, storyComponents, type Fixture} from '../../pages/storybook/storyCatalog';
import StoryCanvas from '../../pages/storybook/StoryCanvas.vue';
import CodeExampleBlock from './CodeExampleBlock.vue';
import ComponentPreviewTheme from './ComponentPreviewTheme.vue';
import ExampleAnchor from './ExampleAnchor.vue';
import MarkdownDescription from './MarkdownText.vue';

const props = defineProps<{
  componentName: string;
  entry: ComponentEntry;
  packageName: string;
  example: AuthoredExample;
}>();

const view = shallowRef<Component>();
const fixtures = shallowRef<readonly Fixture[]>([]);
const loaded = ref(false);
const tab = ref<'description' | 'code' | 'install'>('description');
const emptyOverrides = {};

function stripUsePrefix(name: string): string {
  const stripped = name.replace(/^use/, '');
  return stripped ? stripped.charAt(0).toUpperCase() + stripped.slice(1) : name;
}

function storySubjectCandidates(): string[] {
  const name = props.componentName;
  if (props.packageName === '@astryxdesign/charts') {
    const chartMap: Record<string, string> = {
      Chart: 'ChartsChart', ChartAxis: 'ChartsChartAxis', ChartGrid: 'ChartsChartGrid',
      ChartLegend: 'ChartsLegend', ChartSwatch: 'ChartsSwatch', ChartTooltip: 'ChartsTooltip',
    };
    return [chartMap[name] ?? `Charts${name}`];
  }
  if (props.packageName === '@astryxdesign/vega') return ['VegaChart'];
  if (props.packageName === '@astryxdesign/richtext') return [name === 'RichTextEditor' ? 'RichTextEditor' : 'RichTextEditor'];
  return [name, props.entry.parentDoc ?? '', props.entry.group ?? '', stripUsePrefix(name)].filter(Boolean);
}

const fixture = computed(() => {
  const target = normalizeStory(props.example.label);
  const rows = fixtures.value.filter(item => !/a11y|accessibility/i.test(item.name));
  return rows.find(item => normalizeStory(item.title ?? item.name) === target)
    ?? rows.find(item => target.includes(normalizeStory(item.name)) || normalizeStory(item.name).includes(target))
    ?? rows.find(item => item.officialSource)
    ?? rows[0];
});

const exampleId = computed(() => exampleAnchorId(`${props.componentName}-${props.example.label.toLowerCase().replace(/\s+/g, '-')}`));
const strippedCode = computed(() => stripCodeExampleCopyrightHeader(props.example.code));
const description = computed(() => {
  const lines = strippedCode.value.split('\n');
  const comment: string[] = [];
  let seenImports = false;
  for (const line of lines) {
    if (/^import\s/.test(line)) { seenImports = true; continue; }
    if (seenImports && line.trim() === '') {
      if (comment.length) break;
      continue;
    }
    if (seenImports && line.trim().startsWith('//')) {
      comment.push(line.trim().replace(/^\/\/\s?/, ''));
      continue;
    }
    if (seenImports) break;
  }
  return comment.join(' ');
});

onMounted(async () => {
  for (const candidate of storySubjectCandidates()) {
    if (!storyComponents.some(item => item.name === candidate)) continue;
    try {
      const loadedGroup = await loadStoryGroup(candidate);
      if (loadedGroup.fixtures.length > 0) {
        view.value = loadedGroup.component;
        fixtures.value = loadedGroup.fixtures;
        break;
      }
    } catch {
      // Fall through to the code-only presentation for examples without a ported story.
    }
  }
  loaded.value = true;
});
</script>

<template>
  <ExampleAnchor :id="exampleId">
    <ComponentPreviewTheme>
      <div class="cd-example-block">
        <Card variant="default" :padding="3" class="cd-example-preview-card">
          <VStack :gap="3">
            <Text type="body" weight="medium">{{ example.label }}</Text>
            <div class="cd-example-live" :data-loading="!loaded || undefined">
              <StoryCanvas
                v-if="fixture"
                :component="view"
                :fixture="fixture"
                :overrides="emptyOverrides" />
              <Text v-else-if="loaded" type="supporting" color="secondary">
                This example is shown as source because its interactive fixture is not ported yet.
              </Text>
            </div>
          </VStack>
        </Card>
        <div class="cd-example-controls">
          <HStack h-align="space-between" v-align="center" width="100%">
            <TabList v-model:value="tab" size="sm">
              <Tab value="description" label="Description" />
              <Tab value="code" label="Code" />
              <Tab value="install" label="Install" />
            </TabList>
            <Button variant="ghost" size="sm" label="Open in Playground" href="#/playground" />
          </HStack>
        </div>
        <div class="cd-example-panel">
          <template v-if="tab === 'description'">
            <MarkdownDescription :children="description || 'No additional description is available for this example.'" />
          </template>
          <template v-else-if="tab === 'code'">
            <CodeExampleBlock :code="strippedCode" language="tsx" has-copy-button is-wrapped container="section" />
          </template>
          <template v-else>
            <CodeExampleBlock :code="`npm install ${packageName}`" language="bash" has-copy-button container="section" />
          </template>
        </div>
      </div>
    </ComponentPreviewTheme>
  </ExampleAnchor>
</template>

<style scoped>
.cd-example-block {
  display: flex;
  flex-direction: column;
  width: 100%;
  border-radius: var(--radius-container);
}
.cd-example-preview-card {
  width: 100%;
}
.cd-example-live {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 120px;
  min-width: 0;
  padding: var(--spacing-4);
  overflow: auto;
}
.cd-example-live[data-loading] {
  min-height: 80px;
}
.cd-example-controls {
  border-top: 1px solid var(--color-border-subtle);
  padding: var(--spacing-1) var(--spacing-3);
}
.cd-example-panel {
  padding: var(--spacing-4);
  background: var(--color-background-muted);
}
.cd-example-panel :deep(.astryx-code-block),
.cd-example-panel :deep(pre) {
  max-width: 100%;
}
</style>
