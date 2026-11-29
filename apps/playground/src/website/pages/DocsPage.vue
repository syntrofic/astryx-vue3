<script setup lang="ts">
/**
 * 文档页 —— 严格保真移植上游 apps/docsite 的 docs 渲染层：
 * 侧栏（Documentation/Guide/Foundations/Libraries/Canary libraries）
 * + DocPageLayout（display-1 标题、outline、移动端跳转菜单）
 * + ReferenceDocView / TokensDocView / PackageStubPage 三种正文。
 */
import {computed, watch} from 'vue';
import {
  getSiteDocument,
  formatDocProse,
  PACKAGE_DOCS,
  DOC_REDIRECTS,
} from '../data/docCatalog';
import {navigate, revealSiteSection, useSiteSection} from '../router';
import DocsSidebar from '../components/docs/DocsSidebar.vue';
import DocPageLayout from '../components/docs/DocPageLayout.vue';
import ReferenceDocView from '../components/docs/ReferenceDocView.vue';
import TokensDocView from '../components/docs/TokensDocView.vue';
import PackageStubPage from '../components/docs/PackageStubPage.vue';
import NotFoundPage from './NotFoundPage.vue';
import {buildOutline} from '../components/docs/docOutline';
import {COMPONENT_NAMES} from '../components/docs/linkify';
import '../components/docs/docs.css';
import '../components/docs/tokens/tokenPreviews.css';

const props = withDefaults(defineProps<{
  docSlug?: string;
  section?: string;
}>(), {docSlug: 'getting-started', section: undefined});

useSiteSection('docs');

const TOKEN_TOPICS = new Set([
  'tokens', 'color', 'elevation', 'motion', 'shape', 'spacing', 'typography',
]);

/* ---- 折叠 slug 重定向（上游 /docs/<folded> → canonical#anchor） ---- */
watch(
  () => props.docSlug,
  slug => {
    const redirect = DOC_REDIRECTS[slug];
    if (redirect) {
      navigate(redirect.replace(/^\/docs/, '#/docs'), {replace: true});
    }
  },
  {immediate: true},
);

/* ---- 文档解析：guide/foundations 页或包文档 ---- */
const doc = computed(() => {
  const redirect = DOC_REDIRECTS[props.docSlug];
  if (redirect) return undefined; // 等重定向生效
  return getSiteDocument(props.docSlug);
});

const packageDoc = computed(() => {
  if (doc.value?.upstream) {
    return PACKAGE_DOCS.find(pkg => pkg.slug === doc.value!.slug) ?? null;
  }
  if (!doc.value) {
    return (
      PACKAGE_DOCS.find(
        pkg =>
          pkg.slug === `packages/${props.docSlug}` ||
          pkg.package === `@astryxdesign/${props.docSlug}`,
      ) ?? null
    );
  }
  return null;
});

const isTokenTopic = computed(() => doc.value != null && TOKEN_TOPICS.has(doc.value.slug));

/** 应用 fragment 链接改写（`](#frag)` → 深链 hash 路由）。 */
const preparedSections = computed(() => {
  if (!doc.value) return [];
  return doc.value.sections.map(section => ({
    ...section,
    content: section.content.map(block =>
      block.type === 'prose' && typeof block.text === 'string'
        ? {...block, text: formatDocProse(block.text, doc.value!.slug)}
        : block,
    ),
  }));
});

const outline = computed(() => buildOutline(preparedSections.value).outline);

const canonicalSlug = computed(() => doc.value?.slug ?? packageDoc.value?.slug ?? props.docSlug);

/* ---- 侧栏选中态：包文档用 packages/<x> 形态 ---- */
const sidebarSlug = computed(() => {
  if (packageDoc.value) return packageDoc.value.slug;
  return canonicalSlug.value;
});

/* ---- 标题与锚点滚动 ---- */
watch(
  () => [doc.value?.title, packageDoc.value?.title],
  () => {
    const title = doc.value?.title ?? packageDoc.value?.title;
    if (title) document.title = `${title} — Astryx`;
  },
  {immediate: true},
);

watch(
  () => [props.section, props.docSlug],
  () => {
    revealSiteSection(props.section);
  },
  {immediate: true},
);
</script>

<template>
  <NotFoundPage v-if="!doc && !packageDoc && !DOC_REDIRECTS[docSlug]" />
  <div v-else class="docs-page">
    <div class="docs-page__sidebar">
      <DocsSidebar :current-slug="sidebarSlug" />
    </div>
    <div class="docs-page__body">
      <PackageStubPage
        v-if="packageDoc"
        :name="packageDoc.package"
        :version="packageDoc.upstream?.version ?? ''"
        :description="packageDoc.description"
        :canary-only="packageDoc.canaryOnly"
        :body="packageDoc.body" />
      <DocPageLayout
        v-else-if="doc"
        :title="doc.title"
        :description="doc.description"
        :outline="outline">
        <TokensDocView
          v-if="isTokenTopic"
          :title="doc.title"
          :description="doc.description"
          :sections="preparedSections"
          :topic="doc.slug"
          :component-names="COMPONENT_NAMES" />
        <ReferenceDocView
          v-else
          :sections="preparedSections"
          :component-names="COMPONENT_NAMES" />
      </DocPageLayout>
      <div v-else class="docs-page__missing">
        <p>Documentation page not found.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.docs-page {
  display: flex;
  align-items: flex-start;
  width: 100%;
}
.docs-page__sidebar {
  width: 260px;
  flex-shrink: 0;
  position: sticky;
  top: var(--appshell-header-height, 48px);
  height: calc(100dvh - var(--appshell-header-height, 48px));
  overflow-y: auto;
}
.docs-page__body {
  flex: 1;
  min-width: 0;
}
.docs-page__missing {
  padding: var(--spacing-6);
}
@media (max-width: 768px) {
  .docs-page__sidebar {
    display: none;
  }
}
</style>
