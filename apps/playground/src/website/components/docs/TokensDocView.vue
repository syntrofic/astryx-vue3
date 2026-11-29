<script setup lang="ts">
/**
 * 令牌文档视图 —— 移植上游 apps/docsite/src/components/docs/TokensDocView.tsx。
 * 覆盖章节：AnchorHeading level=3 display-3 + 非 table 块 + Card > 嵌套 neutralTheme > 令牌表。
 */
import {computed, h} from 'vue';
import {VStack} from '@syntrofic/core/Layout';
import {Card} from '@syntrofic/core/Card';
import {Theme, useTheme} from '@syntrofic/core/theme';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
import AnchorHeading from './AnchorHeading.vue';
import ContentBlockRenderer, {type DocsContentBlock} from './ContentBlockRenderer.vue';
import ReferenceDocView, {type DocsSection} from './ReferenceDocView.vue';
import {
  ColorTokenTable, SpacingTokenTable, SizeTokenTable, RadiusTokenTable,
  BorderTokenTable, ElevationTokenTable, DurationTokenTable, EasingTokenTable,
  TypographyTokenTable, FontFamilyTokenTable, FontWeightTokenTable, FontSizeTokenTable,
} from './tokens';

const props = defineProps<{
  title: string;
  description?: string;
  sections: DocsSection[];
  topic: string;
  componentNames?: string[];
}>();

const theme = useTheme();

const TOPIC_SECTION_OVERRIDES: Record<string, Record<string, unknown>> = {
  tokens: {
    'Color Tokens': ColorTokenTable,
    'Spacing Tokens': SpacingTokenTable,
    'Size Tokens': SizeTokenTable,
    'Border Tokens': BorderTokenTable,
    'Radius Tokens': RadiusTokenTable,
    'Shadow Tokens': ElevationTokenTable,
    'Duration Tokens': DurationTokenTable,
    'Easing Tokens': EasingTokenTable,
    'Font Family Tokens': FontFamilyTokenTable,
    'Font Size Tokens': FontSizeTokenTable,
    'Font Weight Tokens': FontWeightTokenTable,
    'Type Scale Tokens': TypographyTokenTable,
  },
  color: {'Color Tokens': ColorTokenTable},
  elevation: {'Elevation Scale': ElevationTokenTable},
  motion: {Duration: DurationTokenTable, Easing: EasingTokenTable},
  shape: {'Radius Scale': RadiusTokenTable},
  spacing: {Scale: SpacingTokenTable},
  typography: {
    'Font Families': FontFamilyTokenTable,
    'Font Sizes': FontSizeTokenTable,
    'Font Weights': FontWeightTokenTable,
    'Type Scale': TypographyTokenTable,
  },
};

const mode = computed(() => theme.mode);

/** 上游 TokenSection：覆盖章节渲染（prose 块照常，静态 table 块丢弃）。 */
function makeTokenSection(TableComponent: unknown) {
  return (sectionProps: {section: DocsSection; sectionId: string}) => {
    const prose = sectionProps.section.content.filter(
      (block: DocsContentBlock) => block.type !== 'table',
    );
    return h(VStack, {gap: 4, align: 'start', width: '100%'}, () => [
      h(AnchorHeading, {
        id: sectionProps.sectionId,
        level: 3,
        type: 'display-3',
        title: sectionProps.section.title,
      }),
      ...prose.map((block: DocsContentBlock, i: number) =>
        h(ContentBlockRenderer, {key: i, block}),
      ),
      h(Card, null, () =>
        h(Theme, {theme: neutralTheme, mode: mode.value}, () =>
          h(TableComponent as never, {theme}),
        ),
      ),
    ]);
  };
}

const sectionOverrides = computed(() => {
  const overrideMap = TOPIC_SECTION_OVERRIDES[props.topic] ?? {};
  const out: Record<string, {component: unknown}> = {};
  for (const [sectionTitle, TableComponent] of Object.entries(overrideMap)) {
    out[sectionTitle] = {component: makeTokenSection(TableComponent)};
  }
  return out;
});
</script>

<template>
  <ReferenceDocView
    :sections="sections"
    :component-names="componentNames ?? []"
    :section-overrides="sectionOverrides" />
</template>
