<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Strict Vue replication of the pinned Astryx docsite community page (MIT).
import {Button} from '@syntrofic/core/Button';
import {Theme} from '@syntrofic/core/theme';
import {BRAND_WORDMARK} from '../site/brandMarks';
import {ICON_FIGMA, SOCIAL_ICONS} from '../site/icons';
import TemplateThumbnail from '../TemplateThumbnail.vue';
import ThemeShowcaseStore from '../components/themes/ThemeShowcaseStore.vue';
import {getThemeShowcaseContent} from '../components/themes/themeShowcaseContent';
import {useSiteMode} from '../components/templates/useSiteMode';
import {COMMUNITY_CONTRIBUTORS, communityAvatarImage} from '../data/communityContributors';
import '../../../../../packages/theme-butter/src/theme.css';
import '../../../../../packages/theme-butter/src/fonts.css';

const repo = 'https://github.com/meta/astryx';
const vueRepo = 'https://github.com/syntrofic/astryx-vue3';
const wiki = `${repo}/wiki`;
const mode = useSiteMode();
const butterTheme = {name: 'butter', __built: true, tokens: {}};
const butterShowcase = getThemeShowcaseContent('butter');

const ICON_FILE =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>';
const ICON_SCALE =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>';

type Resource = {title: string; description: string; href: string; icon: string};
const channelDescriptions: Record<string, string> = {
  GitHub: 'File bugs and feature requests. Triaged weekly with response within a few days.',
  Discord: 'Hang out with the community in real time. Ask questions, share work, and trade ideas.',
  Facebook: 'Follow the page for announcements, milestones, and community highlights.',
  Instagram: 'See design work, behind-the-scenes, and visual inspiration from the team.',
  Threads: 'Join the conversation and keep up with updates as they happen.',
  X: 'Follow along for release notes, design notes, and behind-the-scenes from the team.',
};
const channels: Resource[] = SOCIAL_ICONS.map(({label, html, href}) => ({
  title: label === 'GitHub' ? 'GitHub Issues' : label,
  description: channelDescriptions[label] ?? '',
  href: label === 'GitHub' ? `${href}/issues` : href,
  icon: html,
}));
const resources: {label: string; items: Resource[]}[] = [
  {label: 'Contributing', items: [
    {title: 'Contributing Guide', description: 'The full process, what we accept, and how proposals get reviewed.', href: `${wiki}/Contributing`, icon: ICON_FILE},
    {title: 'Contributing with AI', description: 'How to use AI assistants effectively within Astryx conventions.', href: `${wiki}/Contributing-with-AI-Assistants`, icon: ICON_FILE},
    {title: 'Dev Setup', description: 'Clone, install, build, and run Storybook locally.', href: '#/docs/getting-started', icon: ICON_FILE},
    {title: 'API Conventions', description: 'How components in Astryx are named, shaped, and composed.', href: `${wiki}/API-Conventions`, icon: ICON_FILE},
    {title: 'API Arbitration', description: 'How we settle design disagreements using vibe testing.', href: `${wiki}/API-Arbitration`, icon: ICON_FILE},
  ]},
  {label: 'Design', items: [
    {title: 'Astryx Library', description: 'Official Figma library, by Meta (@meta).', href: 'https://www.figma.com/community/file/1659998707120781098', icon: ICON_FIGMA},
    {title: 'Astryx for Figma', description: 'Community-built by AItoPeople (@aitopeople).', href: 'https://www.figma.com/community/file/1655939158795671259/astryx-for-figma', icon: ICON_FIGMA},
    {title: 'Astryx Design System for Figma v0.1', description: 'Community-built by Adrian Stefan (@stefdrian).', href: 'https://www.figma.com/community/file/1661363854016665156/astryx-design-system-for-figma-v0-1', icon: ICON_FIGMA},
  ]},
  {label: 'Communications', items: channels},
  {label: 'Legal', items: [
    {title: 'Code of Conduct', description: 'Our standards for respectful collaboration and how we handle reports.', href: `${repo}/blob/main/CODE_OF_CONDUCT.md`, icon: ICON_SCALE},
    {title: 'MIT License', description: 'Astryx is open source under the MIT License. Free to use.', href: `${repo}/blob/main/LICENSE`, icon: ICON_SCALE},
  ]},
];

const steps = [
  {number: '01', title: 'Share a proposal', description: 'Describe the problem you ran into and what you think should change. We respond within a week.'},
  {number: '02', title: 'Shape it together', description: 'We co-explore research, use cases, and design options until the right shape becomes obvious.'},
  {number: '03', title: 'Ship it experimentally', description: 'New components ship in @astryxdesign/lab first, where the team and real users put them through their paces.'},
  {number: '04', title: 'Make it official', description: 'Once battle-tested and refined, the work graduates from @astryxdesign/lab into @astryxdesign/core for everyone to use.'},
];
const paths = [
  {key: 'bug', title: 'Fix a bug', description: 'Spot something broken? File an issue to confirm it, then submit a change with a clear reproduction.', effort: '~2 hours', href: `${repo}/issues/new?template=bug.yml`, image: `${import.meta.env.BASE_URL}website/community/feature-bug.png`, alt: 'Bug report illustration with issue tracker and code snippet'},
  {key: 'docs', title: 'Improve the docs', description: 'Fix typos, improve examples, and fill gaps. Reviewed for correctness and clarity.', effort: '~30 min', href: `${repo}/issues/new/choose`, image: `${import.meta.env.BASE_URL}website/community/feature-docs.png`, alt: 'Docs page preview showing the Astryx documentation site'},
  {key: 'template', title: 'Add a template', description: 'Show components in realistic context. Templates are training signal for both humans and LLMs.', effort: '~half day', href: `${wiki}/Contributing-Templates`},
  {key: 'theme', title: 'Build a theme', description: 'Full visual control through defineTheme(). Tokens, component overrides, and mode switching.', effort: '~1 day', href: '#/docs/theme'},
];
const templateRows = [
  ['product-gallery', 'ide'],
  ['payment-form', 'login-split', 'settings-sidebar'],
];
/* Official wall is 1152x378 at (144, 232) on desktop and 342x378 on mobile.
   Slots are avatar-center x,y in px on the 1152-wide wall; x is scaled as a
   percentage so mobile keeps the same layout. Rotations are unchanged. */
// Official AvatarWall slots: [left %, top %, rotate deg] inside the 1px-bordered wall.
const avatarSlots = [
  [8, 10, -5], [24, 6, 3], [40, 12, -4], [60, 8, 5], [76, 11, -3], [92, 6, 6],
  [8, 88, 4], [24, 92, -6], [40, 86, 3], [60, 90, -4], [76, 88, 5], [92, 94, -3],
] as const;
const avatars = COMMUNITY_CONTRIBUTORS.map((contributor, index) => ({
  key: `${contributor.login}-${index}`,
  ...communityAvatarImage(contributor.avatarUrl),
}));
</script>

<template>
  <div class="site-container community">
    <div class="community__intro">
      <p class="community__port-note">
        This Vue 3 port is a community project.
        Contribute to the Vue implementation on
        <a :href="vueRepo" target="_blank" rel="noopener noreferrer">GitHub</a>.
        The links below are for upstream Astryx (React).
      </p>
      <div class="community__hero">
        <div class="community__hero-text">
          <h1>Build with us</h1>
          <p>A friendly community of designers and engineers shaping the system together.</p>
        </div>
        <div class="community__actions">
          <Button variant="secondary" size="md" label="Browse Issues" :href="`${repo}/issues`" />
          <Button variant="primary" size="md" label="Start Contributing" :href="`${wiki}/Contributing`" />
        </div>
      </div>
      <div class="community__wall">
        <div class="community__avatars" aria-hidden="true">
          <img v-for="(avatar, index) in avatars" :key="avatar.key"
            :src="avatar.src" :srcset="avatar.srcset" width="48" height="48" alt=""
            :style="{left: `${avatarSlots[index][0]}%`, top: `${avatarSlots[index][1]}%`, transform: `translate(-50%, -50%) rotate(${avatarSlots[index][2]}deg)`}" />
        </div>
        <div class="community__wall-content">
          <span class="community__wordmark" role="img" aria-label="Astryx" v-html="BRAND_WORDMARK" />
          <p>A growing community of designers and engineers ship Astryx together.<br />Your name could be next.</p>
          <a :href="`${repo}/graphs/contributors`" target="_blank" rel="noopener noreferrer">See contributors</a>
        </div>
      </div>
    </div>

    <section class="community__contributions" aria-labelledby="community-process">
      <div class="community__process">
        <div>
          <h2 id="community-process">How we build together</h2>
          <p>Contributing to Astryx means contributing to the system, not to a single component. Each step has a clear gate, so you always know what comes next.</p>
        </div>
        <div v-for="step in steps" :key="step.number" class="community__step">
          <span>{{ step.number }}</span>
          <div><h3>{{ step.title }}</h3><p>{{ step.description }}</p></div>
        </div>
      </div>
      <div class="community__paths">
        <a v-for="path in paths" :key="path.title" class="community__path" :href="path.href">
          <h3>{{ path.title }}</h3>
          <p>{{ path.description }}</p>
          <small>{{ path.effort }}</small>
          <div v-if="path.image" class="community__path-media">
            <img :src="path.image" :alt="path.alt" loading="lazy" />
          </div>
          <div v-else-if="path.key === 'template'" class="community__template-preview" inert>
            <div v-for="(row, rowIndex) in templateRows" :key="rowIndex" class="community__template-row" :class="row.length === 3 ? 'community__template-row--three' : 'community__template-row--two'">
              <div v-for="slug in row" :key="slug" class="community__template-tile">
                <TemplateThumbnail :slug="slug" aspect-ratio="16/11.5" :render-width="1100" border-radius="0" />
              </div>
            </div>
          </div>
          <div v-else class="community__theme-preview" inert>
            <div class="community__theme-preview-inner">
              <div class="community__theme-store-frame">
                <Theme :theme="butterTheme" :mode="mode">
                  <div class="community__theme-store-viewport">
                    <div class="community__theme-store-scale">
                      <ThemeShowcaseStore v-bind="butterShowcase ?? {}" />
                    </div>
                  </div>
                </Theme>
              </div>
              <Theme :theme="butterTheme" :mode="mode">
                <div class="community__theme-rail" aria-hidden="true">
                  <i class="community__swatch community__swatch--blue" />
                  <i class="community__swatch community__swatch--yellow" />
                  <i class="community__swatch community__swatch--cream" />
                  <b>Aa</b>
                </div>
              </Theme>
            </div>
          </div>
        </a>
      </div>
    </section>

    <section class="community__resources" aria-labelledby="community-resources">
      <h2 id="community-resources">Resources</h2>
      <div v-for="category in resources" :key="category.label" class="community__resource-category">
        <h3>{{ category.label }}</h3>
        <ul>
          <li v-for="resource in category.items" :key="resource.title">
            <a :href="resource.href" :target="resource.href.startsWith('https:') ? '_blank' : undefined" :rel="resource.href.startsWith('https:') ? 'noopener noreferrer' : undefined">
              <span class="community__resource-icon" v-html="resource.icon" />
              <span class="community__resource-copy"><span class="community__resource-title">{{ resource.title }}</span><span class="community__resource-desc">{{ resource.description }}</span></span>
            </a>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<style scoped>
.community.site-container { max-width: 1200px; }
.community { display: flex; flex-direction: column; gap: calc(var(--spacing-12) * 2); padding-block: var(--spacing-6); }
.community h1, .community h2, .community h3, .community p { margin: 0; }
.community h1, .community h2, .community h3 { font-family: var(--font-family-heading); color: var(--color-text-primary); }
.community h1 { font-size: var(--text-display-1-size, 42px); line-height: var(--text-display-1-leading, 1.24); font-weight: var(--text-display-1-weight, 600); }
.community__resources > h2 { font-size: var(--text-display-2-size, 35px); line-height: var(--text-display-2-leading, 1.2); font-weight: var(--text-display-2-weight, 600); max-width: 680px; }
.community__process h2 { font-size: var(--text-display-3-size, 29px); line-height: var(--text-display-3-leading, 1.25); font-weight: var(--text-display-3-weight, 600); }
.community h3 { font-size: var(--text-heading-3-size, 16px); line-height: var(--text-heading-3-leading, 1.35); font-weight: var(--text-heading-3-weight, 600); }
.community p, .community small { color: var(--color-text-secondary); font-size: 14px; line-height: 20px; }
.community__intro { display: grid; gap: var(--spacing-4); }
.community__hero { display: flex; justify-content: space-between; align-items: flex-end; gap: var(--spacing-6); }
.community__hero-text { max-width: 480px; display: grid; gap: var(--spacing-1); }
.community__actions { display: flex; gap: var(--spacing-2); flex-wrap: wrap; }
.community__wall { position: relative; isolation: isolate; min-block-size: 378px; overflow: hidden; border: 1px solid transparent; border-radius: var(--radius-container); background: var(--color-background-body); padding: var(--spacing-12) var(--spacing-6); box-sizing: border-box; }
.community__avatars { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
.community__avatars img { position: absolute; width: 48px; height: 48px; border-radius: var(--radius-element); object-fit: cover; } /* official forces 48×48 (some GitHub sources are 48×47) */
.community__wall-content { position: relative; z-index: 1; min-height: 280px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--spacing-3); text-align: center; }
.community__wordmark { color: var(--color-brand); }
.community__wordmark :deep(svg) { width: auto; height: 56px; display: block; }
.community__wall-content p { max-width: 480px; color: var(--color-text-primary); }
.community__wall-content a { color: var(--color-text-secondary); font-size: 12px; line-height: 20px; text-decoration: underline; text-underline-offset: auto; display: inline-flex; align-items: center; gap: 2px; }
.community__contributions { display: grid; grid-template-columns: 1fr 2fr; align-items: start; gap: var(--spacing-6); }
.community__process { display: flex; flex-direction: column; gap: var(--spacing-5); min-width: 0; }
.community__process > div:first-child { display: grid; gap: var(--spacing-1); }
.community__step { display: flex; align-items: flex-start; gap: var(--spacing-3); }
.community__step > span { color: var(--color-text-secondary); font-variant-numeric: tabular-nums; font-weight: 600; min-width: 28px; flex: none; }
.community__step > div { display: grid; gap: var(--spacing-1); }
.community__step p, .community__path small { font-size: var(--text-supporting-size, 12px); line-height: var(--text-supporting-leading, 16px); }
.community__paths { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--spacing-4); min-width: 0; }
.community__path { display: flex; flex-direction: column; gap: var(--spacing-1); min-height: 100%; padding: var(--spacing-5); border-radius: var(--radius-container); color: var(--color-text-primary); background: var(--astryx-marketing-feature-card-bg, var(--color-background-muted)); text-decoration: none; overflow: hidden; }
.community__path:hover h3 { text-decoration: underline; }
.community__path > p { color: var(--color-text-primary); }
.community__path-media { margin-block: auto calc(-1 * var(--spacing-5)); margin-inline: calc(-1 * var(--spacing-5)); padding-block-start: var(--spacing-4); width: calc(100% + 2 * var(--spacing-5)); overflow: hidden; }
.community__path-media img { display: block; width: 100%; height: auto; max-width: none; }
.community__template-preview { container-type: inline-size; container-name: templatesPreview; pointer-events: none; width: 100%; padding-block-start: var(--spacing-4); display: flex; flex-direction: column; gap: var(--spacing-5); }
.community__template-row { display: grid; gap: var(--spacing-5); }
.community__template-row--two { grid-template-columns: 1fr 1fr; width: 150%; margin-inline: -25%; }
.community__template-row--three { grid-template-columns: repeat(3, 1fr); width: 225%; margin-inline: -62.5%; }
.community__template-tile { overflow: hidden; border: 1px solid var(--color-border); border-radius: var(--radius-inner); background: var(--color-background-surface); box-shadow: var(--shadow-med); }
.community__theme-preview { pointer-events: none; width: 100%; padding-block-start: var(--spacing-4); margin-block-start: auto; container-type: inline-size; }
.community__theme-preview-inner { display: flex; align-items: flex-start; gap: var(--spacing-4); width: calc(100% + 80px); margin-inline: -40px; }
.community__theme-store-frame { width: calc(100% - 72px); flex: none; overflow: hidden; border-radius: var(--radius-inner); box-shadow: var(--shadow-med); background: var(--color-background-body); }
.community__theme-store-viewport { width: 100%; aspect-ratio: 1000 / 768; overflow: hidden; }
.community__theme-store-scale { width: 1000px; transform-origin: top left; transform: scale(calc((100cqw + 8px) / 1000px)); }
.community__theme-rail { display: flex; flex-direction: column; gap: var(--spacing-2); align-items: flex-start; padding-block-start: 2px; }
.community__swatch { width: 22px; height: 22px; border-radius: 50%; border: 1px solid rgba(29, 28, 17, .12); }
.community__swatch--blue { background: var(--color-accent); }
.community__swatch--yellow { background: var(--color-background-yellow); }
.community__swatch--cream { background: var(--color-background-body); }
.community__theme-rail b { font-family: Sarina, 'Brush Script MT', 'Snell Roundhand', cursive; font-size: 24px; line-height: 1; font-weight: 400; color: var(--color-accent); }
.community__resources { display: grid; gap: var(--spacing-8); }
.community__resource-category { display: grid; gap: var(--spacing-2); }
.community__resources ul { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--spacing-2) var(--spacing-6); padding: 0; margin: 0 0 0 calc(-1 * var(--spacing-3)); width: calc(100% + var(--spacing-3)); list-style: none; }
.community__resources li a { display: flex; align-items: center; gap: var(--spacing-2); color: var(--color-text-primary); text-decoration: none; border-radius: var(--radius-element); padding: var(--spacing-2); }
.community__resources li a:hover { background: var(--color-background-muted); }
.community__resource-copy { display: grid; gap: 0; min-width: 0; }
.community__resource-title { font-size: 14px; line-height: 20px; font-weight: 400; color: var(--color-text-primary); }
.community__resource-desc { color: var(--color-text-secondary); font-size: 12px; line-height: 20px; font-weight: 400; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.community__resource-icon { display: grid; place-items: center; width: 36px; height: 36px; flex: none; border-radius: var(--radius-element); background: var(--color-background-muted); }
@media (max-width: 900px) {
  .community__contributions { grid-template-columns: 1fr; }
  .community__resources ul { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 760px) {
  .community__hero { flex-direction: column; align-items: flex-start; }
}
@media (max-width: 720px) {
  .community__paths { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .community__resources ul { grid-template-columns: 1fr; }
}
</style>
