<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/(site)/templates/page.tsx.

/**
 * @file TemplatesPage.vue
 * @input Generated template metadata, URL preview state, live thumbnails, and
 *   the query-synced preview dialog.
 * @output Renders a wide, three-column filterable gallery with scaled
 *   1440×900 live previews; `?preview=<slug>` (inside the hash route) drives
 *   the preview dialog.
 * @position Public `/templates` docsite route replication.
 *
 * Upstream contract notes (verified against the live docsite):
 * - The gallery is ONE flat grid sorted alphabetically by template name —
 *   the category groups only order the filter chips (GROUP_ORDER) and scope
 *   what a filter shows. `blank` (scaffold) never appears; `login`, `table`
 *   and `theme-showcase` are hidden-from-overview upstream; `messaging-shell`
 *   is not ready. 53 tiles result.
 * - Desktop tiles reveal a dark hover overlay with name, two-line
 *   description and Preview / Open in Playground buttons; mobile tiles are
 *   plain and the whole card opens the preview.
 */
import {computed, defineAsyncComponent, ref, watch} from 'vue';
import {Heading, Text} from '@syntrofic/core/Text';
import {VStack, HStack} from '@syntrofic/core/Stack';
import {Section} from '@syntrofic/core/Section';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Grid} from '@syntrofic/core/Grid';
import {Button} from '@syntrofic/core/Button';
import {Overlay} from '@syntrofic/core/Overlay';
import {ToggleButton, ToggleButtonGroup} from '@syntrofic/core/ToggleButton';
import {useRoute, useSiteSection} from '../router';
import TemplateThumbnail from '../TemplateThumbnail.vue';
import {
  buildTemplatePlaygroundHref,
  buildTemplatePreviewHref,
} from '../components/templates/templateUrl';
import {TEMPLATE_GALLERY_META} from '../components/templates/templateGalleryMeta.generated';
import {useIsMobile} from '../components/templates/useIsMobile';
import type {TemplatePreviewItem} from '../components/templates/templatePreview.types';

const TemplatePreviewDialog = defineAsyncComponent(() =>
  import('../components/templates/TemplatePreviewDialog.vue'),
);

/** Display order for the top-level category groups. Groups not listed here
 *  are appended alphabetically; untagged templates fall under 'Other'. */
const GROUP_ORDER = [
  'Dashboard',
  'Table',
  'Form',
  'Settings',
  'Login',
  'Tools',
  'Content',
  'AI Chat',
  'Gallery',
  'Shell',
];

const OTHER_GROUP = 'Other';

/** Derive the group heading from a category string. The group is the text
 *  before the first ' - ' separator (e.g. 'Dashboard - Analytics' → 'Dashboard').
 *  Standalone categories without a separator (e.g. 'Settings') are their own
 *  group. Untagged templates fall under 'Other'. */
function groupOf(category: string): string {
  if (!category) {
    return OTHER_GROUP;
  }
  const idx = category.indexOf(' - ');
  return idx === -1 ? category : category.slice(0, idx);
}

/** Sort rank for a category group: GROUP_ORDER first, then 'Other' last. */
function groupRank(group: string): number {
  const i = GROUP_ORDER.indexOf(group);
  if (i !== -1) {
    return i;
  }
  return group === OTHER_GROUP ? Number.MAX_SAFE_INTEGER : GROUP_ORDER.length;
}

/** Upstream `sortTemplatesByTitle`. */
function sortTemplatesByTitle<T extends {name: string}>(templates: readonly T[]): T[] {
  return [...templates].sort((left, right) => left.name.localeCompare(right.name));
}

interface TemplateItem {
  name: string;
  description: string;
  slug: string;
  href: string;
  category: string;
}

const isMobile = useIsMobile();
const {route, navigate} = useRoute();
useSiteSection('templates');

// Flat, display-ordered list of available templates. Ordered by category
// group (per GROUP_ORDER) then name, so the single grid stays stable.
const items = computed<TemplateItem[]>(() => {
  const visible = TEMPLATE_GALLERY_META.filter(t => t.isReady && !t.isHiddenFromOverview);

  return visible
    .map(t => ({
      name: t.name,
      description: t.description,
      slug: t.slug,
      href: `/templates/${t.slug}`,
      category: t.category,
    }))
    .sort((a, b) => {
      const ga = groupOf(a.category);
      const gb = groupOf(b.category);
      return (
        groupRank(ga) - groupRank(gb) ||
        ga.localeCompare(gb) ||
        a.name.localeCompare(b.name)
      );
    });
});

const activeCategory = ref('All');

// Filter options: 'All' plus each category group present, in display order.
const categories = computed(() => {
  const present = [...new Set(items.value.map(i => groupOf(i.category)))].sort(
    (a, b) => groupRank(a) - groupRank(b) || a.localeCompare(b),
  );
  return ['All', ...present];
});

const filteredItems = computed(() => {
  const visibleItems =
    activeCategory.value === 'All'
      ? items.value
      : items.value.filter(i => groupOf(i.category) === activeCategory.value);
  return sortTemplatesByTitle(visibleItems);
});

// Flattened display-order list backing the preview dialog's prev/next
// navigation, plus a slug -> index lookup for opening at a given card.
const flatItems = computed<TemplatePreviewItem[]>(() =>
  filteredItems.value.map(i => ({
    slug: i.slug,
    name: i.name,
    description: i.description,
    category: groupOf(i.category),
  })),
);
const indexBySlug = computed(() => {
  const m = new Map<string, number>();
  flatItems.value.forEach((it, i) => m.set(it.slug, i));
  return m;
});

// ———————— `?preview=` URL sync (hash-query adaptation) ————————
// Upstream keeps `?preview=` authoritative for deep links and soft navigation.
// Here the query lives inside the hash route (`#/templates?preview=<slug>`);
// the router exposes it as `route.query`. All writes use replace, exactly
// like upstream's router.replace — preview state never stacks history entries.

const openSlug = ref<string | null>(null);
// Upstream lazy-loads the dialog after hydration, so a deep-linked preview
// still plays the Dialog entry animation (not the hydration "settled" path).
// Mount closed, then open, to take the same path.
const previewDialogMounted = ref(false);
const hasLoadedPreview = ref(false);

const previewParam = computed<string | null>(() => {
  if (route.value.page !== 'templates') return null;
  const query = route.value.query;
  if (!query) return null;
  return new URLSearchParams(query).get('preview');
});

const validPreviewSlug = computed<string | null>(() => {
  const param = previewParam.value;
  return param != null && indexBySlug.value.has(param) ? param : null;
});

function writePreviewParam(slug: string | null): void {
  navigate(buildTemplatePreviewHref('/templates', route.value.query ?? '', slug), {replace: true});
}

// URL → state adoption, plus invalid-param stripping (upstream
// TemplatePreviewURLSync). A slug outside the current filter is invalid, so
// changing the filter with a preview open closes the dialog and strips the
// param — the upstream cascade, kept intact.
watch(
  [validPreviewSlug, previewParam],
  ([valid, raw]) => {
    if (route.value.page !== 'templates') return;
    if (valid !== null) {
      hasLoadedPreview.value = true;
    }
    openSlug.value = valid;
    if (raw != null && valid == null) {
      writePreviewParam(null);
    }
  },
  {immediate: true},
);

const openIndex = computed<number | null>(() =>
  openSlug.value != null ? (indexBySlug.value.get(openSlug.value) ?? null) : null,
);

function setOpenIndex(index: number | null): void {
  const nextSlug = index !== null ? (flatItems.value[index]?.slug ?? null) : null;
  if (nextSlug !== null) {
    hasLoadedPreview.value = true;
  }
  openSlug.value = nextSlug;
  writePreviewParam(nextSlug);
}

function openPreview(slug: string): void {
  const i = indexBySlug.value.get(slug);
  if (i !== undefined) {
    setOpenIndex(i);
  }
}

function handleOpenChange(open: boolean): void {
  if (!open) {
    setOpenIndex(null);
  }
}

function handleCategoryChange(value: string | string[] | null): void {
  activeCategory.value = typeof value === 'string' ? value : 'All';
}

const CARD_STYLE = {
  '--color-overlay': 'color-mix(in srgb, var(--color-on-light) 78%, transparent)',
} as Record<string, string>;
</script>

<template>
  <Section :max-width="1600" :padding="6" class="s-page" style="margin-inline: auto">
    <VStack :gap="10">
      <!-- Header -->
      <VStack :gap="6" h-align="stretch">
        <VStack :gap="2">
          <Heading :level="1" type="display-1" justify="center">
            Templates
          </Heading>
          <Text type="body" color="secondary" justify="center">
            Ready-to-use page templates to kickstart your project.
          </Text>
        </VStack>
        <ToggleButtonGroup
          label="Filter templates by category"
          :value="activeCategory"
          class="tpl-gallery-filter"
          @update:value="handleCategoryChange">
          <ToggleButton v-for="category in categories" :key="category" :label="category" :value="category" />
        </ToggleButtonGroup>
      </VStack>

      <!-- Body -->
      <Grid
        :class="{'tpl-grid--covered': previewDialogMounted && openIndex !== null}"
        :columns="{minWidth: isMobile ? 280 : 360, max: 3}"
        :gap="6"
        width="100%">
        <ClickableCard
          v-for="item in filteredItems"
          :key="item.slug"
          :padding="0"
          width="100%"
          max-width="100%"
          :label="`Preview ${item.name}`"
          :style="CARD_STYLE"
          @click="openPreview(item.slug)">
          <Overlay
            v-if="!isMobile"
            show-on="hover"
            scrim="dark">
            <TemplateThumbnail
              :slug="item.slug"
              :render-width="1440"
              aspect-ratio="16/10" />
            <template #content>
              <VStack
                role="presentation"
                justify="end"
                h-align="start"
                height="100%"
                width="100%"
                :gap="4"
                class="tpl-gallery-overlay-content"
                @click="openPreview(item.slug)">
                <VStack :gap="0.5">
                  <Heading :level="3">{{ item.name }}</Heading>
                  <Text :max-lines="2">{{ item.description }}</Text>
                </VStack>
                <HStack :gap="2">
                  <Button
                    label="Preview"
                    variant="secondary"
                    @click="openPreview(item.slug)" />
                  <Button
                    label="Open in Playground"
                    variant="secondary"
                    :href="buildTemplatePlaygroundHref(item.slug)"
                    @click.stop />
                </HStack>
              </VStack>
            </template>
          </Overlay>
          <TemplateThumbnail
            v-else
            :slug="item.slug"
            :render-width="1440"
            aspect-ratio="16/10" />
        </ClickableCard>
      </Grid>
    </VStack>

    <TemplatePreviewDialog
      v-if="hasLoadedPreview"
      :items="flatItems"
      :index="openIndex ?? 0"
      :is-open="previewDialogMounted && openIndex !== null"
      :variant="isMobile ? 'fullscreen' : undefined"
      @open-change="handleOpenChange"
      @index-change="setOpenIndex"
      @vue:mounted="previewDialogMounted = true" />
  </Section>
</template>

<style>
/* The open preview dialog covers the whole viewport (16px inset, overlay
 * backdrop), so the live thumbnails behind it are never visible. Skip
 * rendering them while it is open: dozens of live template trees otherwise
 * compete with the dialog for paint (headless full-page captures dropped the
 * dialog entirely). Upstream's grid likewise paints blank under the dialog. */
.tpl-grid--covered .tpl-thumbnail {
  content-visibility: hidden;
}

/* Upstream stylex `styles.categoryFilter` + the overlay click layer. */
.tpl-gallery-filter {
  flex-wrap: wrap;
  justify-content: center;
}
.tpl-gallery-overlay-content {
  cursor: pointer;
  padding: 8px;
  box-sizing: border-box;
}
/* The site's unlayered `.site a` reset (color: inherit) beats the layered
 * core variant color on link-buttons; inside the white-on-dark overlay the
 * secondary anchor would inherit white onto a light fill. Restate the
 * variant color unlayered — the consumer-override escape hatch the cascade
 * layering exists for. */
.tpl-gallery-overlay-content a.astryx-button[data-variant='secondary'] {
  color: var(--color-text-primary);
}
</style>
