<script setup lang="ts">
import {computed, onErrorCaptured, onMounted, reactive, ref, shallowRef, watch} from 'vue';
import type {Component} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {Icon} from '@syntrofic/core/Icon';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {TextInput} from '@syntrofic/core/TextInput';
import {Text} from '@syntrofic/core/Text';
import type {ComponentEntry, PropDoc} from '../../data/componentLibrary';
import {loadStoryGroup, storyComponents, type Fixture} from '../../pages/storybook/storyCatalog';
import StoryCanvas from '../../pages/storybook/StoryCanvas.vue';
import CodeExampleBlock from './CodeExampleBlock.vue';
import ComponentPreviewTheme from './ComponentPreviewTheme.vue';

const props = defineProps<{comp: ComponentEntry; packageName: string; minimal?: boolean}>();

type ControlKind = 'enum' | 'boolean' | 'string' | 'number';
interface ControlRow {
  prop: PropDoc;
  kind: ControlKind;
  options: string[];
}

const view = shallowRef<Component>();
const fixtures = shallowRef<readonly Fixture[]>([]);
const failed = ref(false);
const showCode = ref(false);
const overlayOpen = ref(false);
const renderKey = ref(0);
const state = reactive<Record<string, unknown>>({});

function stripUsePrefix(name: string): string {
  const stripped = name.replace(/^use/, '');
  return stripped ? stripped.charAt(0).toUpperCase() + stripped.slice(1) : name;
}
function storySubjectCandidates(): string[] {
  const name = props.comp.name;
  if (props.packageName === '@astryxdesign/charts') {
    const chartMap: Record<string, string> = {
      Chart: 'ChartsChart', ChartAxis: 'ChartsChartAxis', ChartGrid: 'ChartsChartGrid',
      ChartLegend: 'ChartsLegend', ChartSwatch: 'ChartsSwatch', ChartTooltip: 'ChartsTooltip',
    };
    return [chartMap[name] ?? `Charts${name}`];
  }
  if (props.packageName === '@astryxdesign/vega') return ['VegaChart'];
  if (props.packageName === '@astryxdesign/richtext') return ['RichTextEditor'];
  return [name, props.comp.parentDoc ?? '', props.comp.group ?? '', stripUsePrefix(name)].filter(Boolean);
}
function splitUnion(type: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let index = 0; index < type.length; index++) {
    const char = type[index];
    if (quote) {
      if (char === quote && type[index - 1] !== '\\') quote = '';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') quote = char;
    else if ('([{<'.includes(char)) depth++;
    else if (')]}>'.includes(char)) depth--;
    else if (char === '|' && depth === 0) {
      parts.push(type.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(type.slice(start).trim());
  return parts.filter(Boolean);
}
function parseControl(prop: PropDoc): ControlRow | undefined {
  if (/^(on[A-Z]|children|className|xstyle|style|ref|elementRef|slot)/.test(prop.name)) return undefined;
  const type = prop.type.trim();
  const union = splitUnion(type);
  if (union.length > 1 && union.every(part => /^(['"]).*\1$/.test(part) || /^(true|false)$/.test(part))) {
    return {prop, kind: 'enum', options: union.map(part => part.replace(/^['"]|['"]$/g, ''))};
  }
  if (type === 'boolean' || type === 'boolean | undefined') return {prop, kind: 'boolean', options: []};
  if (type === 'number' || type === 'number | undefined') return {prop, kind: 'number', options: []};
  if (type === 'string' || type === 'string | undefined') return {prop, kind: 'string', options: []};
  return undefined;
}
function coerceValue(value: unknown, kind: ControlKind): unknown {
  if (kind === 'boolean') return value === true || value === 'true';
  if (kind === 'number') {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  }
  return value == null ? '' : String(value).replace(/^['"]|['"]$/g, '');
}
const controls = computed(() => props.comp.props.map(parseControl).filter((row): row is ControlRow => row != null).slice(0, 24));
const fixture = computed(() => fixtures.value.find(item => !/a11y|accessibility|stress|performance/i.test(item.name)) ?? fixtures.value[0]);
const isOverlay = computed(() => props.comp.playground?.overlay === true || props.comp.playground?.overlayControl != null);
const overlayProp = computed(() => props.comp.playground?.overlayControl?.stateProp ?? 'isOpen');

function initializeState() {
  for (const row of controls.value) {
    const configured = props.comp.playground?.defaults?.[row.prop.name];
    const raw = configured ?? row.prop.default;
    if (raw != null) state[row.prop.name] = coerceValue(raw, row.kind);
    else if (row.kind === 'enum') state[row.prop.name] = row.options[0] ?? '';
    else if (row.kind === 'boolean') state[row.prop.name] = false;
    else if (row.kind === 'number') state[row.prop.name] = 0;
    else state[row.prop.name] = row.prop.name === 'label' ? props.comp.displayName : '';
  }
}
const overrides = computed(() => {
  const output: Record<string, unknown> = {};
  for (const row of controls.value) output[row.prop.name] = state[row.prop.name];
  if (isOverlay.value) {
    output[overlayProp.value] = overlayOpen.value || props.comp.playground?.overlayControl?.openValue === true;
    output.onOpenChange = (value: boolean) => { overlayOpen.value = value; };
  }
  if (Object.hasOwn(state, 'value')) output['onUpdate:value'] = (value: unknown) => { state.value = value; };
  return output;
});
const missingRequired = computed(() => props.comp.props.filter(prop => prop.required && !/^(on[A-Z]|children)/.test(prop.name) && !(prop.name in overrides.value) && !(fixture.value?.props && prop.name in fixture.value.props)).map(prop => prop.name));
const generatedCode = computed(() => {
  const entries = Object.entries(overrides.value).filter(([, value]) => typeof value !== 'function');
  const attrs = entries.map(([name, value]) => {
    if (value === true) return `  ${name}`;
    if (typeof value === 'number' || typeof value === 'boolean') return `  ${name}={${JSON.stringify(value)}}`;
    return `  ${name}=${JSON.stringify(String(value))}`;
  }).join('\n');
  return `import {${props.comp.name}} from '${props.packageName}/${props.comp.moduleName}';\n\n<${props.comp.name}${attrs ? `\n${attrs}\n` : ' '}/>`;
});

function setControl(name: string, value: unknown) {
  state[name] = value;
}
function resetAfterError() {
  failed.value = false;
  renderKey.value++;
}

onErrorCaptured(error => {
  failed.value = true;
  console.error(`Interactive preview for ${props.comp.name} failed`, error);
  return false;
});

onMounted(async () => {
  initializeState();
  for (const candidate of storySubjectCandidates()) {
    if (!storyComponents.some(item => item.name === candidate)) continue;
    try {
      const loaded = await loadStoryGroup(candidate);
      if (loaded.fixtures.length) {
        view.value = loaded.component;
        fixtures.value = loaded.fixtures;
        return;
      }
    } catch {
      // Fall through; the panel still explains the missing preview.
    }
  }
});
watch(() => props.comp.name, () => {
  failed.value = false;
  showCode.value = false;
  overlayOpen.value = false;
  renderKey.value++;
}, {flush: 'post'});
</script>

<template>
  <ComponentPreviewTheme>
    <Card variant="muted" :padding="0" class="cd-interactive-preview">
      <div class="cd-show-code">
        <Button
          variant="ghost"
          size="sm"
          :label="showCode ? 'Hide code' : 'Show code'"
          is-icon-only
          @click="showCode = !showCode">
          <template #icon><Icon icon="code" size="sm" /></template>
        </Button>
      </div>
      <Center v-if="!showCode" :min-height="200" class="cd-preview-stage">
        <template v-if="failed">
          <VStack :gap="2" h-align="center">
            <Text type="supporting" color="secondary">The interactive preview failed to render.</Text>
            <Button variant="secondary" size="sm" label="Reset preview" @click="resetAfterError" />
          </VStack>
        </template>
        <template v-else-if="isOverlay && !overlayOpen">
          <VStack :gap="3" h-align="center">
            <Text type="supporting" color="secondary">Opens as a full-screen overlay — nothing renders while it is closed.</Text>
            <Button variant="secondary" size="sm" label="Open preview" @click="overlayOpen = true" />
          </VStack>
        </template>
        <StoryCanvas
          v-else-if="fixture"
          :key="renderKey"
          :component="view"
          :fixture="fixture"
          :overrides="overrides" />
        <Text v-else type="supporting" color="secondary">
          This component does not have a ported interactive fixture yet.
        </Text>
      </Center>
      <div v-else class="cd-preview-code">
        <CodeExampleBlock :code="generatedCode" language="tsx" has-copy-button is-wrapped container="section" />
      </div>
    </Card>
    <VStack v-if="!minimal" :gap="3" class="cd-knobs">
      <Text v-if="missingRequired.length" type="supporting" color="secondary">
        Missing required props: {{ missingRequired.join(', ') }}
      </Text>
      <div v-if="controls.length" class="cd-knob-grid">
        <template v-for="row in controls" :key="row.prop.name">
          <Switch
            v-if="row.kind === 'boolean'"
            :label="row.prop.name"
            size="sm"
            :value="Boolean(state[row.prop.name])"
            @update:value="setControl(row.prop.name, $event)" />
          <Selector
            v-else-if="row.kind === 'enum'"
            :label="row.prop.name"
            size="sm"
            :options="row.options.map(value => ({value, label: value}))"
            :value="String(state[row.prop.name] ?? '')"
            @update:value="setControl(row.prop.name, $event)" />
          <NumberInput
            v-else-if="row.kind === 'number'"
            :label="row.prop.name"
            size="sm"
            :value="Number(state[row.prop.name] ?? 0)"
            @update:value="setControl(row.prop.name, $event)" />
          <TextInput
            v-else
            :label="row.prop.name"
            size="sm"
            :value="String(state[row.prop.name] ?? '')"
            @update:value="setControl(row.prop.name, $event)" />
        </template>
      </div>
      <Text v-else type="supporting" color="secondary">
        No serializable props are exposed for interactive editing.
      </Text>
    </VStack>
  </ComponentPreviewTheme>
</template>

<style scoped>
.cd-interactive-preview {
  position: relative;
  width: 100%;
  overflow: clip;
}
.cd-show-code {
  position: absolute;
  z-index: 2;
  top: var(--spacing-2);
  right: var(--spacing-2);
}
.cd-preview-stage {
  width: 100%;
  min-width: 0;
  padding: var(--spacing-4);
}
.cd-preview-code {
  padding: var(--spacing-4);
  padding-top: var(--spacing-8);
}
.cd-knobs {
  width: 100%;
}
.cd-knob-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--spacing-3);
  width: 100%;
}
</style>
