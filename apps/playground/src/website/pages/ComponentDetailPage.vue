<script setup lang="ts">
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {Heading, Text} from '@syntrofic/core/Text';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {VStack, HStack} from '@syntrofic/core/Stack';
import {Link} from '@syntrofic/core/Link';
import AccessibilityPanel from '../components/component-detail/Accessibility.vue';
import Anatomy from '../components/component-detail/Anatomy.vue';
import BestPractices from '../components/component-detail/BestPractices.vue';
import CodeExampleBlock from '../components/component-detail/CodeExampleBlock.vue';
import ComponentSidebar from '../components/component-detail/ComponentSidebar.vue';
import Deprecation from '../components/component-detail/Deprecation.vue';
import ExampleBlock from '../components/component-detail/ExampleBlock.vue';
import HookSignature from '../components/component-detail/HookSignature.vue';
import InteractivePreview from '../components/component-detail/InteractivePreview.vue';
import MarkdownText from '../components/component-detail/MarkdownText.vue';
import PropsTable from '../components/component-detail/PropsTable.vue';
import Theming from '../components/component-detail/Theming.vue';
import {
  componentHref,
  examplesForComponent,
  findComponentEntry,
  hasInteractivePlayground,
  hasThemingContent,
  setupExamplesForComponent,
} from '../data/componentLibrary';
import {navigate, useRoute} from '../router';

const props = defineProps<{docSlug?: string}>();
const {path} = useRoute();
const resolved = computed(() => findComponentEntry(props.docSlug));
const comp = computed(() => resolved.value?.entry);
const packageName = computed(() => resolved.value?.packageName ?? '@astryxdesign/core');
const packageVersion = computed(() => resolved.value?.packageMeta?.version);
const examples = computed(() => comp.value ? examplesForComponent(comp.value.name) : []);
const setupExamples = computed(() => comp.value ? setupExamplesForComponent(comp.value.name) : []);
const hasPlayground = computed(() => comp.value ? hasInteractivePlayground(comp.value) : false);
const hasTheming = computed(() => comp.value ? hasThemingContent(comp.value.theming) : false);
const hasAccessibility = computed(() => Boolean(comp.value && ((comp.value.usage?.accessibility?.length ?? 0) > 0 || (comp.value.usage?.accessibilityThemeCoverage?.length ?? 0) > 0)));
const isReady = computed(() => comp.value?.isReady !== false);
const importCode = computed(() => comp.value ? `import {${comp.value.name}} from '${packageName.value}/${comp.value.moduleName}';` : '');
const requestedTab = computed(() => new URLSearchParams(path.value.split('?')[1]?.split('#')[0] ?? '').get('tab') ?? 'overview');
const validTabs = computed(() => [
  'overview',
  hasPlayground.value ? 'playground' : 'properties',
  ...(hasTheming.value ? ['theming'] : []),
  ...(hasAccessibility.value ? ['accessibility'] : []),
]);
const activeTab = computed(() => validTabs.value.includes(requestedTab.value) ? requestedTab.value : 'overview');
function selectTab(value: string) {
  if (!comp.value) return;
  navigate(`/components/${encodeURIComponent(comp.value.name)}${value === 'overview' ? '' : `?tab=${value}`}`);
}
const related = computed(() => [...(comp.value?.relatedComponents ?? []), ...(comp.value?.relatedHooks ?? [])]);
</script>

<template>
  <div class="cd-page-shell">
    <ComponentSidebar />
    <div v-if="!comp" class="cd-not-found">
      <VStack :gap="3">
        <Heading :level="1" type="display-1">Component not found</Heading>
        <Text type="body" color="secondary">No registry entry exists for “{{ docSlug }}”.</Text>
        <Button variant="secondary" label="Browse components" href="#/components" />
      </VStack>
    </div>
    <div v-else class="cd-detail-layout">
      <div class="cd-showcase-stage">
        <InteractivePreview minimal :comp="comp" :package-name="packageName" />
      </div>
      <section class="cd-content-section">
        <VStack :gap="4">
          <VStack :gap="2">
            <Heading :level="1" type="display-1">{{ comp.displayName }}</Heading>
            <HStack :gap="1" v-align="center" wrap="wrap">
              <Text type="supporting" color="secondary">
                <template v-if="!isReady">Canary · </template>{{ packageName }}<template v-if="packageVersion"> v{{ packageVersion }}</template> · {{ comp.moduleName }}
              </Text>
              <Badge v-if="comp.stability" :label="comp.stability" variant="warning" />
              <Deprecation v-if="comp.deprecated" badge-only :deprecation="comp.deprecated" />
              <Text v-if="!isReady" type="supporting" color="secondary"> · npm install {{ packageName }}@canary</Text>
            </HStack>
          </VStack>
          <Deprecation v-if="comp.deprecated" :deprecation="comp.deprecated" />
          <CodeExampleBlock :code="importCode" language="typescript" has-copy-button />
          <Divider />
          <TabList :value="activeTab" @update:value="selectTab" role="tablist">
            <Tab value="overview" label="Overview" />
            <Tab :value="hasPlayground ? 'playground' : 'properties'" :label="hasPlayground ? 'Playground' : 'Properties'" />
            <Tab v-if="hasTheming" value="theming" label="Theming" />
            <Tab v-if="hasAccessibility" value="accessibility" label="Accessibility" />
          </TabList>

          <VStack v-if="activeTab === 'overview'" :gap="8" class="cd-overview-prose">
            <MarkdownText :children="comp.usage?.description ?? comp.description" />
            <VStack v-if="comp.usage?.bestPractices?.length" :gap="3">
              <Heading :level="2" type="display-3">Best practices</Heading>
              <BestPractices :items="comp.usage.bestPractices" />
            </VStack>
            <VStack v-if="comp.usage?.anatomy?.length" :gap="3">
              <Heading :level="2" type="display-3">Anatomy</Heading>
              <Anatomy :elements="comp.usage.anatomy" />
            </VStack>
            <VStack v-if="comp.params || comp.returns" :gap="4">
              <HookSignature :params="comp.params" :returns="comp.returns" :type-defs="comp.typeDefs" />
            </VStack>
            <VStack v-if="examples.length" :gap="4">
              <Heading :level="2" type="display-3">Examples</Heading>
              <ExampleBlock
                v-for="example in examples"
                :key="example.label"
                :component-name="comp.name"
                :entry="comp"
                :package-name="packageName"
                :example="example" />
            </VStack>
            <VStack v-if="setupExamples.length" :gap="3">
              <Heading :level="2" type="display-3">Setup</Heading>
              <VStack v-for="example in setupExamples" :key="example.label" :gap="2">
                <Text type="supporting" color="secondary">{{ example.label }}</Text>
                <CodeExampleBlock :code="example.code" language="tsx" has-copy-button is-wrapped />
              </VStack>
            </VStack>
            <VStack v-if="related.length" :gap="2">
              <Heading :level="2" type="display-3">Related</Heading>
              <HStack :gap="3" wrap="wrap">
                <Link v-for="name in related" :key="name" :href="componentHref(name)" has-underline>{{ name }}</Link>
              </HStack>
            </VStack>
          </VStack>

          <VStack v-else-if="activeTab === 'playground'" :gap="4">
            <InteractivePreview :comp="comp" :package-name="packageName" />
            <PropsTable :props="comp.props" heading="Props" />
          </VStack>
          <PropsTable v-else-if="activeTab === 'properties'" :props="comp.props" />
          <Theming v-else-if="activeTab === 'theming'" :comp="comp" />
          <AccessibilityPanel
            v-else-if="activeTab === 'accessibility'"
            :component-name="comp.name"
            :requirements="comp.usage?.accessibility ?? []" />
        </VStack>
      </section>
    </div>
  </div>
</template>

<style scoped>
.cd-page-shell {
  display: flex;
  gap: var(--spacing-8);
  width: min(1240px, 100%);
  margin-inline: auto;
  padding: var(--spacing-6);
}
.cd-detail-layout { min-width: 0; flex: 1; }
.cd-showcase-stage {
  position: sticky;
  top: 44px;
  z-index: 10;
  max-height: 400px;
  overflow: auto;
  margin: calc(var(--spacing-6) * -1) calc(var(--spacing-6) * -1) var(--spacing-4);
  padding: var(--spacing-4) var(--spacing-6);
  background: var(--color-background-page);
  backdrop-filter: blur(16px);
}
.cd-content-section {
  max-width: 960px;
  margin-inline: auto;
  padding: var(--spacing-6);
}
.cd-overview-prose {
  font-size: 1rem;
  line-height: 1.75;
}
.cd-not-found { flex: 1; padding-block: 80px; }
@media (max-width: 900px) {
  .cd-page-shell { flex-direction: column; padding: var(--spacing-4); }
  .cd-showcase-stage { max-height: 250px; margin-inline: calc(var(--spacing-4) * -1); padding-inline: var(--spacing-4); }
  .cd-content-section { padding-inline: 0; }
}
</style>
