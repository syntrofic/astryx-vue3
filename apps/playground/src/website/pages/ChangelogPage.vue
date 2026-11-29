<script setup lang="ts">
import {computed, nextTick, shallowRef, watch} from 'vue';
import {Markdown} from '@syntrofic/core/Markdown';
import {Pagination} from '@syntrofic/core/Pagination';
import {CHANGELOG_PACKAGES, DEFAULT_CHANGELOG, changelogPath, releaseSection} from '../data/changelog';
import {linkifyReleaseNotes} from '../data/changelogLinks';
import {currentPath, resolveRoute, revealSiteSection, useSiteSection} from '../router';

interface Release {
  version: string;
  body: string;
}
const props = defineProps<{docSlug?: string}>();
const loadPages = import.meta.glob<Release[]>('../data/changelog/*.json', {import: 'default'});
const selection = computed(() => {
  const slug = props.docSlug || DEFAULT_CHANGELOG;
  const match = /^([a-z]+)(?:\/([1-9]\d*))?$/.exec(slug);
  const pkg = CHANGELOG_PACKAGES.find(candidate => candidate.slug === match?.[1]);
  const page = Number(match?.[2] ?? '1');
  return pkg && page <= pkg.pageCount ? {pkg, page} : null;
});
const releases = shallowRef<Release[] | null>(null);
const loadFailed = shallowRef(false);
const href = (page: number, section?: string) =>
  `#${changelogPath(selection.value?.pkg.slug, page, section)}`;
const pageHref = (page: number) => href(page);

watch(selection, async (current, _previous, onCleanup) => {
  releases.value = null;
  loadFailed.value = false;
  if (current == null) return;
  let active = true;
  onCleanup(() => { active = false; });
  try {
    const load = loadPages[`../data/changelog/${current.pkg.slug}-${current.page}.json`];
    if (!load) throw new Error('Release page unavailable');
    const data = await load();
    if (!active) return;
    releases.value = data.map(release => ({
      ...release,
      // Registry bodies byte-preserve the upstream release, including its
      // `# x.y.z` heading. This page already renders that version as the
      // section heading/anchor, so remove only the duplicate heading here.
      body: linkifyReleaseNotes(release.body.replace(/^#\s+[^\n]+\n?/, '').trim()),
    }));
    await nextTick();
    if (active) revealSiteSection(resolveRoute(currentPath.value).section);
  } catch {
    if (active) loadFailed.value = true;
  }
}, {immediate: true});

useSiteSection('changelog');
</script>

<template>
  <div class="s-page s-page--changelog">
    <article class="s-changelog s-docs-content site-container">
      <h1>Changelog</h1>
      <p>Release notes for upstream Astryx packages.</p>
      <nav aria-label="Packages" class="s-changelog__packages">
        <a v-for="pkg in CHANGELOG_PACKAGES" :key="pkg.slug"
          class="s-text-link" :href="`#${changelogPath(pkg.slug)}`"
          :aria-current="pkg.slug === selection?.pkg.slug ? 'page' : undefined">
          {{ pkg.name }}
        </a>
      </nav>

      <template v-if="selection">
        <p><a class="s-text-link" :href="selection.pkg.source">Source changelog</a></p>
        <template v-if="releases">
          <section v-for="release in releases" :id="releaseSection(release.version)" :key="release.version"
            class="s-site-section s-changelog__release" tabindex="-1">
            <h2>
              <a :href="href(selection.page, releaseSection(release.version))">{{ release.version }}</a>
            </h2>
            <Markdown class="s-docs-markdown" :heading-level-start="2"
              :children="release.body || '_No changes in this release._'" />
          </section>
          <Pagination v-if="selection.pkg.pageCount > 1" :page="selection.page"
            :total-pages="selection.pkg.pageCount" :get-page-href="pageHref"
            label="Older and newer releases" />
        </template>
        <p v-else role="status">{{ loadFailed ? 'Release notes could not be loaded. The source changelog contains the full history.' : 'Loading release notes…' }}</p>
      </template>
      <p v-else>Release page not found. Choose a package to see its latest releases.</p>
    </article>
  </div>
</template>

<style scoped>
.s-page--changelog {
  background: var(--color-background-surface);
}

.s-page--changelog .s-changelog {
  max-width: 800px;
  padding-block: 40px 100px;
}

.s-changelog__packages {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin-block: 24px;
}

.s-changelog__packages [aria-current="page"] {
  text-decoration: underline;
  text-underline-offset: 4px;
}

.s-changelog__release + .s-changelog__release {
  margin-block-start: 32px;
  border-block-start: 1px solid var(--color-border);
}

.s-changelog__release h2 a {
  color: inherit;
}

.s-changelog__release:last-of-type {
  margin-block-end: 32px;
}
</style>
