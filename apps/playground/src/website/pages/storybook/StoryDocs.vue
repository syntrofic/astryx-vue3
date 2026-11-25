<script setup lang="ts">
import {computed} from 'vue';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Markdown} from '@syntrofic/core/Markdown';
import {Heading} from '@syntrofic/core/Text';
import {useSiteSection} from '../../router';
import {fixtureLabel, fixtureRouteName, storyCanvasPath, storyPath, type Fixture} from './storyCatalog';
import type {StoryDoc} from './storyDocs';

const props = defineProps<{
  name: string; docs: StoryDoc; fixtures: readonly Fixture[]; componentDescription?: string;
  canvasSettings?: URLSearchParams; examplesInCanvas?: boolean;
}>();
useSiteSection('storybook');
function exampleHref(fixture: Fixture) {
  const story = fixtureRouteName(fixture);
  return `#${props.examplesInCanvas && props.canvasSettings ? storyCanvasPath(props.name, story, props.canvasSettings) : storyPath(props.name, story)}`;
}
function exampleFrameHref(fixture: Fixture) {
  const settings = new URLSearchParams(props.canvasSettings);
  settings.set('viewportFrame', '1');
  return `#${storyCanvasPath(props.name, fixtureRouteName(fixture), settings)}`;
}
const documentedFixtures = computed(() => props.fixtures.filter(fixture =>
  !fixture.metadata?.docsDisabled && !fixture.metadata?.excludedTags?.includes('autodocs')));
const framedFixtures = computed(() => documentedFixtures.value.filter(fixture => fixture.metadata?.docsFrame));
const usageDescription = computed(() => props.docs.usage?.description === props.componentDescription
  ? undefined : props.docs.usage?.description);
const importSource = computed(() => {
  const api = props.docs.vue;
  if (!api) return;
  const from = api.importPaths?.[0] ?? `@syntrofic/${api.package}`;
  return `import {${api.exportName}} from '${from}';`;
});
const memberSections = computed(() => [
  {label: 'Vue events', typeLabel: 'Payload', items: props.docs.vue?.events},
  {label: 'Vue slots', typeLabel: 'Slot props', items: props.docs.vue?.slots},
  {label: 'Vue template ref', typeLabel: 'Type', items: props.docs.vue?.exposed},
  {label: 'Parameters', typeLabel: 'Astryx type', items: props.docs.hookReference?.params},
  {label: 'Return values', typeLabel: 'Astryx type', items: props.docs.hookReference?.returns},
].filter(section => section.items?.length));
</script>

<template>
  <article class="story-docs" :aria-label="`${name} documentation`">
    <Markdown v-if="componentDescription" :children="componentDescription" />
    <section v-if="importSource || documentedFixtures.length">
      <Heading :level="3">Vue usage</Heading>
      <CodeBlock v-if="importSource" :code="importSource" language="typescript" width="100%" />
      <p v-if="docs.vue?.typeParameters">Type parameters <code>{{ docs.vue.typeParameters }}</code></p>
      <ul v-if="documentedFixtures.length" class="story-docs__examples" aria-label="Vue examples">
        <li v-for="fixture in documentedFixtures" :key="fixtureRouteName(fixture)">
          <a class="s-text-link" :href="exampleHref(fixture)">{{ fixtureLabel(fixture) }}</a>
        </li>
      </ul>
    </section>

    <section v-if="framedFixtures.length" aria-label="Live examples">
      <iframe v-for="fixture in framedFixtures" :key="fixtureRouteName(fixture)" class="story-docs__frame"
        :src="exampleFrameHref(fixture)" :height="fixture.metadata?.docsFrame" :title="fixtureLabel(fixture)"
        loading="lazy" sandbox="allow-scripts allow-same-origin" />
    </section>

    <section v-if="docs.vue?.callSignatures?.length">
      <Heading :level="3">Call signatures</Heading>
      <template v-for="(signature, index) in docs.vue.callSignatures" :key="index">
        <CodeBlock :code="signature.type" language="typescript" width="100%" />
        <Markdown v-if="signature.description" :children="signature.description" />
      </template>
    </section>

    <section v-if="usageDescription || docs.usage?.bestPractices?.length">
      <Heading :level="3">Usage guidance</Heading>
      <Markdown v-if="usageDescription" :children="usageDescription" />
      <ul v-if="docs.usage?.bestPractices?.length">
        <li v-for="practice in docs.usage?.bestPractices" :key="practice.description">
          <strong>{{ practice.guidance ? 'Do' : 'Avoid' }}</strong>
          <Markdown :children="practice.description" display="inline" />
        </li>
      </ul>
    </section>

    <section v-if="docs.usage?.anatomy?.length">
      <Heading :level="3">Anatomy</Heading>
      <dl>
        <template v-for="part in docs.usage.anatomy" :key="part.name">
          <dt>{{ part.name }} <small>{{ part.required ? 'Required' : 'Optional' }}</small></dt>
          <dd><Markdown :children="part.description" /></dd>
        </template>
      </dl>
    </section>

    <section v-if="docs.props.length">
      <Heading :level="3">Props</Heading>
      <div class="story-docs__table" tabindex="0" role="region" :aria-label="`${name} props`">
        <table>
          <thead><tr><th scope="col">Prop</th><th scope="col">Type</th><th scope="col">Default</th><th scope="col">Description</th></tr></thead>
          <tbody>
            <tr v-for="(prop, index) in docs.props" :key="`${index}-${prop.name}`">
              <th scope="row">
                <code>{{ prop.name }}</code>
                <small v-if="prop.vue?.required ?? prop.required">Required</small>
                <small v-if="prop.stability">{{ prop.stability }}</small>
              </th>
              <td>
                <code v-if="prop.vue?.type">{{ prop.vue.type }}</code>
                <template v-if="prop.type && prop.type !== prop.vue?.type">
                  <small v-if="prop.vue?.type || docs.vue">Astryx</small>
                  <code>{{ prop.type }}</code>
                </template>
                <span v-else-if="!prop.vue?.type && !prop.type">—</span>
              </td>
              <td>
                <template v-if="prop.vue">
                  <code v-if="prop.vue.defaultLabel !== undefined">{{ prop.vue.defaultLabel }}</code>
                  <span v-else>—</span>
                  <small v-if="prop.default !== null && prop.default !== prop.vue.defaultLabel">
                    Astryx default <code>{{ prop.default }}</code>
                  </small>
                </template>
                <code v-else-if="prop.default !== null">{{ prop.default }}</code>
                <span v-else>—</span>
              </td>
              <td>
                <Markdown v-if="prop.description" :children="prop.description" />
                <p v-if="prop.slotElements?.length">
                  Slot elements: {{ prop.slotElements.map(element => element.__element).join(', ') }}
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-for="member in memberSections" :key="member.label">
      <Heading :level="3">{{ member.label }}</Heading>
      <div class="story-docs__table" tabindex="0" role="region" :aria-label="`${name} ${member.label}`">
        <table>
          <thead><tr><th scope="col">Name</th><th scope="col">{{ member.typeLabel }}</th><th scope="col">Description</th></tr></thead>
          <tbody>
            <tr v-for="(item, index) in member.items" :key="`${item.name}-${index}`">
              <th scope="row">
                <code>{{ item.name }}</code>
                <small v-if="'required' in item && item.required">Required</small>
              </th>
              <td><code>{{ item.type }}</code></td>
              <td>
                <Markdown v-if="item.description" :children="item.description" />
                <small v-if="'default' in item && item.default !== undefined">Default <code>{{ item.default }}</code></small>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="docs.usage?.accessibility?.length">
      <Heading :level="3">Accessibility requirements</Heading>
      <dl>
        <template v-for="requirement in docs.usage.accessibility" :key="`${requirement.category}-${requirement.name}`">
          <dt>{{ requirement.name }} <small v-if="requirement.category">{{ requirement.category }}</small></dt>
          <dd>
            <p v-if="requirement.criterion || requirement.requirement">
              {{ [requirement.criterion, requirement.requirement].filter(Boolean).join(' · ') }}
            </p>
            <Markdown :children="requirement.description" />
            <p v-if="requirement.states?.length">States: {{ requirement.states.join(', ') }}</p>
          </dd>
        </template>
      </dl>
    </section>

    <section v-if="docs.theming?.targets?.length || docs.theming?.vars?.length || docs.theming?.derived?.length || docs.theming?.componentIcons?.length">
      <Heading :level="3">Theming</Heading>
      <ul v-if="docs.theming.targets?.length">
        <li v-for="target in docs.theming.targets" :key="target.className">
          <code>.{{ target.className }}</code>
          <p v-if="target.visualProps?.length">Visual props: {{ target.visualProps.join(', ') }}</p>
          <p v-if="target.states?.length">States: {{ target.states.join(', ') }}</p>
        </li>
      </ul>
      <dl>
        <template v-for="variable in docs.theming.vars" :key="variable.name">
          <dt><code>{{ variable.name }}</code> <small v-if="variable.private">Private</small></dt>
          <dd>
            <Markdown :children="variable.description" />
            <p>Default <code>{{ variable.default }}</code></p>
          </dd>
        </template>
        <template v-for="rule in docs.theming.derived" :key="rule.property">
          <dt><code>{{ rule.property }}</code> <small>Derived property</small></dt>
          <dd>
            <p v-if="rule.vars?.length"><code>{{ rule.vars.join(', ') }}</code></p>
            <p v-if="rule.expand">Expansion: {{ rule.expand }}</p>
            <p v-if="rule.corners">Supports individual corners.</p>
            <p v-if="rule.replaces">Replaces the built-in value.</p>
          </dd>
        </template>
        <template v-for="icon in docs.theming.componentIcons" :key="icon.slot">
          <dt><code>{{ icon.slot }}</code> <small>Icon slot</small></dt>
          <dd>
            <Markdown :children="icon.description" />
            <p>Fallback <Markdown :children="icon.fallback" display="inline" /></p>
            <Markdown :children="icon.whenNull" />
            <ul v-if="icon.state.length">
              <li v-for="field in icon.state" :key="field.name">
                <code>{{ field.name }}</code> · <code>{{ field.type }}</code>
                <Markdown :children="field.description" />
              </li>
            </ul>
          </dd>
        </template>
      </dl>
    </section>

    <section v-if="docs.examples.length">
      <Heading :level="3">Astryx React examples</Heading>
      <details v-for="(example, index) in docs.examples" :key="`${index}-${example.label}`">
        <summary>{{ example.label }}</summary>
        <CodeBlock :code="example.code.trim()" language="tsx" width="100%" max-height="24rem" />
      </details>
    </section>
  </article>
</template>

<style scoped>
.story-docs, .story-docs section { display: grid; min-inline-size: 0; }
.story-docs { gap: var(--spacing-5); }
.story-docs section { gap: var(--spacing-1); }
.story-docs p, .story-docs dl, .story-docs ul { margin-block: 0; }
.story-docs li + li { margin-block-start: var(--spacing-1); }
.story-docs dt { font-weight: 600; }
.story-docs dd { margin-inline-start: 0; margin-block-end: var(--spacing-2); }
.story-docs small { color: var(--color-text-secondary); font-weight: 400; }
.story-docs li strong { margin-inline-end: var(--spacing-1); }
.story-docs__examples { display: flex; flex-wrap: wrap; gap: var(--spacing-1) var(--spacing-3); }
.story-docs__examples li + li { margin-block-start: 0; }
.story-docs__frame { display: block; inline-size: 100%; border: 1px solid var(--color-border); }
.story-docs__table { overflow: auto; }
.story-docs table { width: 100%; border-collapse: collapse; text-align: start; }
.story-docs td, .story-docs th { padding: var(--spacing-1); border-block-end: 1px solid var(--color-border); vertical-align: top; }
.story-docs th { text-align: start; }
.story-docs th small { display: block; }
.story-docs td code { overflow-wrap: anywhere; }
.story-docs summary { cursor: pointer; }
</style>
