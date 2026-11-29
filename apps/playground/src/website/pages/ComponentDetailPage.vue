<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {Heading, Text} from '@syntrofic/core/Text';
import {Section} from '@syntrofic/core/Section';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {VStack} from '@syntrofic/core/Stack';
import AccessibilityPanel from '../components/component-detail/Accessibility.vue';
import ComponentSidebar from '../components/component-detail/ComponentSidebar.vue';
import Deprecation from '../components/component-detail/Deprecation.vue';
import InteractivePreview from '../components/component-detail/InteractivePreview.vue';
import OverviewContent from '../components/component-detail/OverviewContent.vue';
import PropsTable from '../components/component-detail/PropsTable.vue';
import Theming from '../components/component-detail/Theming.vue';
import {
  findComponentEntry,
  hasInteractivePlayground,
  hasThemingContent,
  loadComponentExamples,
  type ComponentExamplePayload,
} from '../data/componentLibrary';
import {navigate, useRoute} from '../router';

/**
 * Component detail page — mirrors upstream
 * `apps/docsite/src/components/component-detail/ComponentDetailClient.tsx`:
 * a display-name header (NOT an h1), the package/version supporting line, an
 * optional tab row (Overview / Properties / Theming / Accessibility) whose
 * panels are query-driven through `?tab=`.
 */
const props = defineProps<{docSlug?: string}>();
const {route} = useRoute();
const resolved = computed(() => findComponentEntry(props.docSlug));
const comp = computed(() => resolved.value?.entry);
const pkg = computed(() => resolved.value?.packageName);
const pkgVersion = computed(() => resolved.value?.packageMeta?.version);

const isReady = computed(() => comp.value?.isReady !== false);

const hasPlayground = computed(() => comp.value ? hasInteractivePlayground(comp.value) : false);
// The replication documents the canary line, matching the pinned upstream.
const hasThemingTab = computed(() => comp.value ? hasThemingContent(comp.value.theming) : false);
const hasAccessibilityTab = computed(() => Boolean(comp.value && (
  (comp.value.usage?.accessibility?.length ?? 0) > 0 ||
  (comp.value.usage?.accessibilityThemeCoverage?.length ?? 0) > 0
)));
const hasTabs = computed(() => hasPlayground.value || hasThemingTab.value || hasAccessibilityTab.value);

const STABILITY_BADGES = {
  experimental: {label: 'Experimental', variant: 'orange'},
  lab: {label: 'Lab', variant: 'purple'},
} as const;
const stabilityBadge = computed(() => {
  const stability = comp.value?.stability;
  return stability != null ? STABILITY_BADGES[stability] : null;
});

// ── Tabs (upstream clamps a stale/hand-edited ?tab= to a tab that exists) ──
const requestedTab = computed(() => new URLSearchParams(route.value.query ?? '').get('tab') ?? 'overview');
const activeTab = computed(() => {
  const requested = requestedTab.value;
  return ((requested === 'properties' && hasPlayground.value) ||
    (requested === 'theming' && hasThemingTab.value) ||
    (requested === 'accessibility' && hasAccessibilityTab.value))
    ? requested
    : 'overview';
});
function selectTab(value: string) {
  if (!comp.value) return;
  navigate(
    `/components/${encodeURIComponent(comp.value.name)}${value === 'overview' ? '' : `?tab=${value}`}`,
    {replace: true},
  );
}

// ── Authored example/showcase blocks, prerendered from the pinned upstream ──
const examplesPayload = ref<ComponentExamplePayload | null>(null);
let examplesRequest = 0;
watch(comp, entry => {
  const request = ++examplesRequest;
  examplesPayload.value = null;
  if (!entry) return;
  void loadComponentExamples(entry.name).then(payload => {
    if (request === examplesRequest) examplesPayload.value = payload;
  });
}, {immediate: true});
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
      <Section :max-width="960" :padding="6" variant="transparent" class="cd-content-section">
        <VStack :gap="4">
          <!-- This heading is independent of the URL: upstream renders the
               display name as display-1 Text, never an h1. -->
          <VStack :gap="2">
            <Text type="display-1" class="cd-display-name">{{ comp.displayName }}</Text>
            <Text type="supporting" color="secondary" class="cd-package-line">
              <template v-if="!isReady">Canary · </template>{{ pkg }}<template v-if="pkgVersion"> v{{ pkgVersion }}</template> · {{ comp.moduleName }}<template v-if="stabilityBadge">&nbsp;<Badge :label="stabilityBadge.label" :variant="stabilityBadge.variant" /></template><template v-if="comp.deprecated">&nbsp;<Deprecation badge-only :deprecation="comp.deprecated" /></template><template v-if="!isReady && pkg"> · npm install {{ pkg }}@canary</template>
            </Text>
          </VStack>

          <Deprecation v-if="comp.deprecated" :deprecation="comp.deprecated" />

          <template v-if="hasTabs">
            <TabList :value="activeTab" has-divider @update:value="selectTab">
              <Tab value="overview" label="Overview" />
              <Tab v-if="hasPlayground" value="properties" label="Properties" />
              <Tab v-if="hasThemingTab" value="theming" label="Theming" />
              <Tab v-if="hasAccessibilityTab" value="accessibility" label="Accessibility" />
            </TabList>

            <OverviewContent
              v-if="activeTab === 'overview'"
              :comp="comp"
              :pkg="pkg"
              :pkg-version="pkgVersion"
              :payload="examplesPayload" />

            <VStack v-else-if="activeTab === 'properties' && hasPlayground" :gap="4">
              <div class="cd-preview-stage">
                <InteractivePreview :comp="comp" :package-name="pkg ?? '@astryxdesign/core'" />
              </div>
              <Section v-if="comp.props.length > 0">
                <VStack :gap="3">
                  <Heading :level="3">Props</Heading>
                  <PropsTable :props="comp.props" />
                </VStack>
              </Section>
            </VStack>

            <Theming v-else-if="activeTab === 'theming' && comp.theming" :comp="comp" />
            <AccessibilityPanel
              v-else-if="activeTab === 'accessibility' && hasAccessibilityTab"
              :component-name="comp.name"
              :requirements="comp.usage?.accessibility ?? []" />
          </template>

          <template v-else>
            <Divider />
            <OverviewContent
              :comp="comp"
              :pkg="pkg"
              :pkg-version="pkgVersion"
              :payload="examplesPayload" />
          </template>
        </VStack>
      </Section>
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
.cd-content-section {
  margin-inline: auto;
  display: block;
}
.cd-display-name {
  display: block;
}
.cd-package-line {
  display: block;
}
/* Upstream previewStage: sticky, top 44px, blurred page background. */
.cd-preview-stage {
  position: sticky;
  top: 44px;
  z-index: 10;
  background-color: var(--color-background-page);
  backdrop-filter: blur(16px);
  max-height: 400px;
  overflow: auto;
  border: var(--border-width, 1px) solid var(--color-border-emphasized);
  border-radius: var(--radius-container);
}
.cd-not-found { flex: 1; padding-block: 80px; }
@media (max-width: 900px) {
  .cd-page-shell { flex-direction: column; padding: var(--spacing-4); }
  .cd-preview-stage { max-height: 250px; }
}
</style>
