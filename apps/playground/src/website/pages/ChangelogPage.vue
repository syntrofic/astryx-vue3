<script setup lang="ts">
import {computed, h, nextTick, shallowRef, watch, type VNodeChild} from 'vue';
import {Markdown} from '@syntrofic/core/Markdown';
import {Pagination} from '@syntrofic/core/Pagination';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Layout';
import {Heading, Text} from '@syntrofic/core/Text';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Carousel} from '@syntrofic/core/Carousel';
import {CHANGELOG_PACKAGES, DEFAULT_CHANGELOG, changelogPath} from '../data/changelog';
import {linkifyReleaseNotes} from '../data/changelogLinks';
import {toSiteHref} from '../components/docs/linkify';
import {currentPath, resolveRoute, revealSiteSection, useSiteSection} from '../router';

function ChangelogLink(linkProps: {href?: string}, {slots}: {slots: {default?: () => VNodeChild}}) {
  const href = linkProps.href ?? '';
  const isExternal = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href);
  return h('a', {
    href: isExternal ? href : toSiteHref(href),
    target: isExternal ? '_blank' : undefined,
    rel: isExternal ? 'noreferrer' : undefined,
  }, slots.default?.());
}
ChangelogLink.props = ['href'];
const markdownComponents = {link: ChangelogLink};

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
const pageHref = (page: number) => `#${changelogPath(selection.value?.pkg.slug, page)}`;
const ignoreChange = () => undefined;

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
    releases.value = data;
    await nextTick();
    if (active) revealSiteSection(resolveRoute(currentPath.value).section);
  } catch {
    if (active) loadFailed.value = true;
  }
}, {immediate: true});

/** Upstream joins five raw releases with horizontal-rule separators before Markdown. */
const markdown = computed(() => {
  if (!releases.value) return '';
  return linkifyReleaseNotes(releases.value.map(release => release.body.trim()).join('\n\n---\n\n'));
});

useSiteSection('changelog');
</script>

<template>
  <Section :max-width="800" :padding="6" class="changelog-frame">
    <VStack :gap="8">
      <VStack :gap="4">
        <Heading :level="1" type="display-1">What's New</Heading>
        <Text type="large" weight="normal" color="secondary">Release notes and changelog for all packages.</Text>
      </VStack>

      <template v-if="selection">
        <TabList :value="selection.pkg.name" :on-change="ignoreChange" has-divider>
          <Carousel :gap="0.5" :has-snap="false">
            <Tab v-for="pkg in CHANGELOG_PACKAGES" :key="pkg.name"
              :value="pkg.name" :label="pkg.name" :href="`#${changelogPath(pkg.slug)}`" />
          </Carousel>
        </TabList>

        <VStack v-if="releases" :gap="8">
          <Markdown :heading-level-start="2" :children="markdown" :components="markdownComponents" />
          <Pagination v-if="selection.pkg.pageCount > 1" :page="selection.page"
            :total-pages="selection.pkg.pageCount" :get-page-href="pageHref"
            :on-change="ignoreChange" label="Older and newer releases" class="changelog-frame__pages" />
        </VStack>
        <Text v-else type="body" color="secondary" role="status">
          {{ loadFailed ? 'Changelogs could not be loaded.' : 'Loading release notes…' }}
        </Text>
      </template>
      <Text v-else type="body" color="secondary">Changelogs could not be loaded.</Text>
    </VStack>
  </Section>
</template>

<style scoped>
.changelog-frame {
  margin-inline: auto;
  --text-body-size: 1rem;
  --text-body-leading: 1.75;
}
.changelog-frame__pages {
  align-self: center;
}
/* Official changelog markdown links (component names, PR numbers, authors)
   are body-colored underlines (stylex xjse4m1). The core reset inherits
   text-decoration: none from the surrounding prose. Scope to markdown so
   Tab and Pagination links stay unchanged. */
.changelog-frame :deep(.astryx-markdown a) {
  text-decoration-line: underline;
  text-decoration-thickness: auto;
  text-underline-offset: auto;
  color: inherit;
}
</style>
