<script setup lang="ts">
import {computed, onMounted, watch} from 'vue';
import {Markdown} from '@syntrofic/core/Markdown';
import {revealSiteSection, useRoute} from '../router';
import {changelogPath} from '../data/changelog';
import {
  FEATURED_DOCS, OTHER_DOCS, PACKAGE_DOCS, REFERENCE_INDEXES, START_DOC, docHeadingAnchors, docPath, docSectionId,
  formatDocCommands, formatDocProse, getSiteDocument, referenceIndexFor, tokenDocument,
} from '../data/docCatalog';
import DocAnchorHeading from './DocAnchorHeading.vue';

const props = defineProps<{docSlug?: string}>();
const slug = computed(() => props.docSlug || START_DOC);
const doc = computed(() => getSiteDocument(slug.value));
const currentSlug = computed(() => doc.value?.slug ?? slug.value);
const isOtherDoc = computed(() => OTHER_DOCS.some(item => item.slug === currentSlug.value));
const activeReferenceIndex = computed(() => referenceIndexFor(doc.value));
const anchors = computed(() => docHeadingAnchors(doc.value));
const agentGuideHref = `${import.meta.env.BASE_URL}llms.txt`;

const prose = (text: string | undefined) => formatDocProse(text ?? '', currentSlug.value);
const {route} = useRoute();
function reveal(): void {
  if (route.value.page !== 'docs') return;
  const section = route.value.section;
  if (section) revealSiteSection(anchors.value.aliases.get(section) ?? section);
}
onMounted(reveal);
watch(route, reveal, {flush: 'post'});
</script>

<template>
  <div class="s-page s-page--docs">
    <div class="site-container">
      <div class="s-docs-layout">
        <aside class="s-docs-sidebar" aria-label="Docs">
          <a
            v-for="item in FEATURED_DOCS"
            :key="item.slug"
            :href="`#${docPath(item.slug)}`"
            :aria-current="item.slug === currentSlug ? 'page' : undefined"
            :data-active="item.slug === currentSlug ? 'true' : undefined">
            {{ item.title }}
          </a>
          <details :key="`guides-${currentSlug}`" class="s-docs-more" :open="isOtherDoc || undefined">
            <summary>All guides</summary>
            <a
              v-for="item in OTHER_DOCS"
              :key="item.slug"
              :href="`#${docPath(item.slug)}`"
              :aria-current="item.slug === currentSlug ? 'page' : undefined"
              :data-active="item.slug === currentSlug ? 'true' : undefined">
              {{ item.title }}
            </a>
          </details>
          <details :key="`references-${currentSlug}`" class="s-docs-more" :open="activeReferenceIndex != null || undefined">
            <summary>CLI reference</summary>
            <template v-for="item in REFERENCE_INDEXES" :key="item.slug">
              <a
                :href="`#${docPath(item.slug)}`"
                :aria-current="item.slug === currentSlug ? 'page' : undefined"
                :data-active="item.slug === currentSlug ? 'true' : undefined">
                {{ item.route === 'authoring/schemas' ? 'Authoring schemas' : item.title }}
              </a>
              <a
                v-if="doc?.kind && activeReferenceIndex?.slug === item.slug"
                :href="`#${docPath(doc.slug)}`"
                aria-current="page"
                data-active="true">
                {{ doc.title }}
              </a>
            </template>
          </details>
          <details :key="`packages-${currentSlug}`" class="s-docs-more" :open="doc?.upstream != null || undefined">
            <summary>Upstream packages</summary>
            <a
              v-for="item in PACKAGE_DOCS"
              :key="item.slug"
              :href="`#${docPath(item.slug)}`"
              :aria-current="item.slug === currentSlug ? 'page' : undefined"
              :data-active="item.slug === currentSlug ? 'true' : undefined">
              {{ item.title }}
            </a>
          </details>
          <a :href="agentGuideHref" type="text/plain">Astryx CLI guidance for agents</a>
        </aside>

        <article v-if="doc" :key="doc.slug" class="s-docs-content">
          <h1>{{ doc.title }}</h1>
          <p v-if="doc.upstream">
            Upstream reference for <code>{{ doc.upstream.name }}</code> {{ doc.upstream.version }}.
            UI examples use React and StyleX.
            <a class="s-text-link" :href="doc.upstream.source">Astryx source README</a>
            · <a class="s-text-link" :href="`#${changelogPath(doc.slug.slice('packages/'.length))}`">Changelog</a>
          </p>
          <p v-else-if="doc.slug === 'cli'">
            <a class="s-text-link" :href="`#${docPath('packages/cli')}`">Astryx CLI package reference</a>
          </p>
          <p v-if="doc.slug === 'packages/cli'">
            <a class="s-text-link" :href="`#${docPath('cli/commands')}`">CLI command reference</a>
          </p>
          <ul v-if="doc.slug === 'theme'">
            <li><a class="s-text-link" :href="`#${docPath('use-a-theme')}`">Use a theme</a></li>
            <li><a class="s-text-link" :href="`#${docPath('author-a-theme')}`">Author a theme</a></li>
          </ul>
          <Markdown v-if="doc.description" :children="prose(doc.description)" class="s-docs-markdown" />

          <section
            v-for="(section, sectionIndex) in doc.sections"
            :id="docSectionId(section, sectionIndex)"
            :key="sectionIndex"
            class="s-site-section"
            tabindex="-1">
            <DocAnchorHeading :level="2" :title="section.title" :slug="currentSlug"
              :section="docSectionId(section, sectionIndex)" />
            <template v-for="(block, index) in section.content" :key="index">
              <Markdown v-if="block.type === 'prose'" :children="prose(block.text)" class="s-docs-markdown" />
              <div v-else-if="block.type === 'code'" class="s-docs-code">
                <div class="s-docs-code__label">
                  <span>{{ block.label ?? block.lang ?? 'code' }}</span>
                  <span>{{ block.lang }}</span>
                </div>
                <pre><code>{{ formatDocCommands(block.code ?? '') }}</code></pre>
              </div>
              <ul v-else-if="block.type === 'list' && block.style !== 'ordered'">
                <li v-for="(item, i) in block.items ?? []" :key="i">
                  <Markdown :children="prose(item)" class="s-docs-markdown" />
                </li>
              </ul>
              <ol v-else-if="block.type === 'list'">
                <li v-for="(item, i) in block.items ?? []" :key="i">
                  <Markdown :children="prose(item)" class="s-docs-markdown" />
                </li>
              </ol>
              <DocAnchorHeading v-else-if="block.type === 'heading' && block.text"
                :id="anchors.blocks.get(block)" :tabindex="anchors.blocks.has(block) ? -1 : undefined"
                :level="block.level === 4 || block.level === 5 || block.level === 6 ? block.level : 3"
                :title="block.text" :slug="currentSlug" :section="anchors.blocks.get(block)"
                class="s-site-section" />
              <div v-else-if="block.type === 'table'" class="s-docs-table-wrap">
                <table class="s-docs-table">
                  <thead>
                    <tr>
                      <th v-for="header in block.headers ?? []" :key="header">
                        <Markdown :children="prose(header)" class="s-docs-markdown" />
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, r) in block.rows ?? []" :key="block.rowIds?.[r] ?? r"
                      :id="block.rowIds?.[r]" :tabindex="block.rowIds?.[r] ? -1 : undefined" :class="{'s-site-section': block.rowIds?.[r]}">
                      <td v-for="(cell, c) in row" :key="c"><Markdown :children="prose(cell)" class="s-docs-markdown" /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else-if="block.type === 'token-ref' && tokenDocument(block.section)">
                <a
                  class="s-text-link"
                  :href="`#${docPath(tokenDocument(block.section)?.slug ?? START_DOC)}`">
                  {{ block.section }}
                </a>
              </p>
              <Markdown v-else-if="block.type === 'reference' && block.target"
                :children="prose(`{@link ${block.target}}`)" class="s-docs-markdown" />
            </template>
          </section>
        </article>

        <article v-else class="s-docs-content">
          <h1>Guide not found</h1>
          <p>Choose a guide from the Docs navigation.</p>
          <a class="s-text-link" :href="`#${docPath(START_DOC)}`">Getting Started</a>
        </article>
      </div>
    </div>
  </div>
</template>
