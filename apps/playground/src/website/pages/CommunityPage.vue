<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from the Astryx v0.7.17 MIT-licensed docsite Community page.
import {onMounted, shallowRef} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {BRAND_WORDMARK} from '../site/brandMarks';
import {ICON_FIGMA, SOCIAL_ICONS} from '../site/icons';

const repo = 'https://github.com/meta/astryx';
const wiki = `${repo}/wiki`;
const upstreamAssets = 'https://raw.githubusercontent.com/meta/astryx/v0.7.17/apps/docsite/public';
const assetBase = `${import.meta.env.BASE_URL}website`;

type Resource = {title: string; description: string; href: string; icon?: string};
const communicationsDescriptions: Record<string, string> = {
  GitHub: 'Report bugs and request features.',
  Discord: 'Ask questions, share your work, and trade ideas with the community.',
  Facebook: 'Follow announcements, milestones, and community highlights.',
  Instagram: 'See design work and behind-the-scenes updates.',
  Threads: 'Join the conversation and follow updates.',
  X: 'Follow release notes and design updates from the team.',
};
const communications: Resource[] = SOCIAL_ICONS.map(({label, html, href}) => ({
  title: label === 'GitHub' ? 'GitHub Issues' : label,
  description: communicationsDescriptions[label] ?? '',
  href: label === 'GitHub' ? `${href}/issues` : href,
  icon: html,
}));
const resources: {label: string; items: Resource[]}[] = [
  {label: 'Contributing', items: [
    {title: 'Contributing Guide', description: 'Learn what Astryx accepts and how proposals are reviewed.', href: `${wiki}/Contributing`},
    {title: 'Contributing with AI', description: 'Use AI assistants within Astryx conventions.', href: `${wiki}/Contributing-with-AI-Assistants`},
    {title: 'Dev Setup', description: 'Set up and run a local development environment.', href: '#/docs/getting-started'},
    {title: 'API Conventions', description: 'Learn how Astryx components are named and composed.', href: `${wiki}/API-Conventions`},
    {title: 'API Arbitration', description: 'See how Astryx resolves API design disagreements.', href: `${wiki}/API-Arbitration`},
  ]},
  {label: 'Design', items: [
    {title: 'Astryx Library', description: 'Official Figma library from Meta.', href: 'https://www.figma.com/community/file/1659998707120781098', icon: ICON_FIGMA},
    {title: 'Astryx for Figma', description: 'Community library from AItoPeople.', href: 'https://www.figma.com/community/file/1655939158795671259/astryx-for-figma', icon: ICON_FIGMA},
    {title: 'Astryx Design System for Figma v0.1', description: 'Community library from Adrian Stefan.', href: 'https://www.figma.com/community/file/1661363854016665156/astryx-design-system-for-figma-v0-1', icon: ICON_FIGMA},
  ]},
  {label: 'Communications', items: communications},
  {label: 'Legal', items: [
    {title: 'Code of Conduct', description: 'Collaboration standards and how to report concerns.', href: `${repo}/blob/main/CODE_OF_CONDUCT.md`},
    {title: 'MIT License', description: 'The open-source license for Astryx.', href: `${repo}/blob/main/LICENSE`},
  ]},
];

const steps = [
  {title: 'Share a proposal', description: 'Describe the problem and the change you propose.'},
  {title: 'Shape it together', description: 'Work with the team to explore research, use cases, and design options.'},
  {title: 'Ship it experimentally', description: 'Try new components in @astryxdesign/lab with real users.'},
  {title: 'Make it official', description: 'Refined components graduate from the lab into @astryxdesign/core.'},
];
const contributionPaths = [
  {title: 'Fix a bug', description: 'Open an issue with a reproduction, then submit a fix.', effort: '~2 hours', href: `${repo}/issues/new?template=bug.yml`, preview: `${upstreamAssets}/feature-bug.png`, alt: 'Bug report illustration'},
  {title: 'Improve the docs', description: 'Fix typos, clarify examples, and fill gaps in the documentation.', effort: '~30 min', href: `${repo}/issues/new/choose`, preview: `${upstreamAssets}/feature-docs.png`, alt: 'Astryx documentation preview'},
  {title: 'Add a template', description: 'Show how to use Astryx components together in a realistic example.', effort: '~half day', href: `${wiki}/Contributing-Templates`, preview: `${assetBase}/templates/dashboard.png`, alt: 'Astryx dashboard template'},
  {title: 'Build a theme', description: 'Use defineTheme() to customize tokens, component styles, and color modes.', effort: '~1 day', href: '#/docs/theme', preview: `${assetBase}/themes/Neutral-Watch.jpg`, alt: 'Astryx storefront theme preview'},
];

const avatarSlots = [
  [10, 8, -5], [6, 24, 3], [12, 40, -4], [8, 60, 5], [11, 76, -3], [6, 92, 6],
  [88, 8, 4], [92, 24, -6], [86, 40, 3], [90, 60, -4], [88, 76, 5], [94, 92, -3],
];
const fallbackAvatars = [
  '1494790108377-be9c29b29330', '1507003211169-0a1dd7228f2d', '1438761681033-6461ffad8d80',
  '1500648767791-00dcc994a43e', '1534528741775-53994a69daeb', '1531427186611-ecfd6d936c79',
  '1517841905240-472988babdf9', '1573496359142-b8d87734a5a2', '1463453091185-61582044d556',
  '1544005313-94ddf0286df2', '1502685104226-ee32379fefbe', '1487412720507-e7ab37603c6f',
].map(id => `https://images.unsplash.com/photo-${id}?w=80&h=80&fit=crop&crop=faces`);
const avatarSources = shallowRef<string[]>([]);

onMounted(async () => {
  try {
    // The v0.7.17 page uses StyleX contributors for its decorative wall.
    const response = await fetch('https://api.github.com/repos/facebook/stylex/contributors?per_page=50');
    if (!response.ok) return;
    const contributors: {avatar_url: string}[] = await response.json();
    avatarSources.value = contributors.slice(0, avatarSlots.length).map(({avatar_url}) => avatar_url);
  } catch {
    // Decorative portraits remain available when the public endpoint fails.
  }
});
</script>

<template>
  <div class="site-container community">
    <div class="community__intro">
      <div class="community__hero">
        <div>
          <h1>Build with us</h1>
          <p>Designers and engineers are shaping Astryx together.</p>
        </div>
        <div class="community__actions">
          <Button variant="secondary" size="md" label="Browse Issues" :href="`${repo}/issues`" />
          <Button variant="primary" size="md" label="Start Contributing" :href="`${wiki}/Contributing`" />
        </div>
      </div>
      <div class="community__wall">
        <div class="community__avatars" aria-hidden="true">
          <img
            v-for="([top, left, rotation], index) in avatarSlots"
            :key="index"
            :src="avatarSources[index] || fallbackAvatars[index]"
            :style="{top: `${top}%`, left: `${left}%`, transform: `translate(-50%, -50%) rotate(${rotation}deg)`}"
            width="48"
            height="48"
            alt="" />
        </div>
        <div class="community__wall-content">
          <span class="community__wordmark" v-html="BRAND_WORDMARK" />
          <p>A growing community of designers and engineers ships Astryx together.<br />Your name could be next.</p>
          <a :href="`${repo}/graphs/contributors`" target="_blank" rel="noopener noreferrer">See contributors</a>
        </div>
      </div>
    </div>

    <section class="community__contributions" aria-labelledby="community-process">
      <div>
        <h2 id="community-process">How we build together</h2>
        <p>Each step takes a proposed contribution closer to becoming part of Astryx.</p>
        <ol class="community__steps">
          <li v-for="(step, index) in steps" :key="step.title">
            <span aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
            <div><h3>{{ step.title }}</h3><p>{{ step.description }}</p></div>
          </li>
        </ol>
      </div>
      <div class="community__paths">
        <a v-for="path in contributionPaths" :key="path.title" class="community__path" :href="path.href">
          <h3>{{ path.title }}</h3>
          <p>{{ path.description }}</p>
          <small>{{ path.effort }}</small>
          <img :src="path.preview" :alt="path.alt" loading="lazy" />
        </a>
      </div>
    </section>

    <section class="community__resources" aria-labelledby="community-resources">
      <h2 id="community-resources">Resources</h2>
      <div v-for="category in resources" :key="category.label">
        <h3>{{ category.label }}</h3>
        <ul>
          <li v-for="resource in category.items" :key="resource.title">
            <a
              :href="resource.href"
              :target="resource.href.startsWith('https:') ? '_blank' : undefined"
              :rel="resource.href.startsWith('https:') ? 'noopener noreferrer' : undefined">
              <span v-if="resource.icon" class="community__resource-icon" v-html="resource.icon" />
              <span><strong>{{ resource.title }}</strong><span>{{ resource.description }}</span></span>
            </a>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<style scoped>
.community { display: flex; flex-direction: column; gap: calc(var(--spacing-12) * 2); padding-block: var(--spacing-6); }
.community h1, .community h2, .community h3, .community p { margin: 0; }
.community h1, .community h2, .community h3 { font-family: var(--font-family-heading); }
.community h1 { font-size: var(--text-display-1-size, 3rem); }
.community h2 { font-size: var(--text-display-3-size, 2rem); }
.community h3 { font-size: var(--text-heading-3-size, 1rem); }
.community p, .community small { color: var(--color-text-secondary); }
.community__intro { display: grid; gap: var(--spacing-4); }
.community__hero, .community__actions { display: flex; gap: var(--spacing-2); flex-wrap: wrap; }
.community__hero { justify-content: space-between; align-items: end; gap: var(--spacing-6); }
.community__wall { position: relative; isolation: isolate; min-block-size: 280px; overflow: hidden; border-radius: var(--radius-container); background: var(--color-background-body); }
.community__avatars { position: absolute; inset: 0; pointer-events: none; }
.community__avatars img { position: absolute; border-radius: var(--radius-element); object-fit: cover; }
.community__wall-content { position: relative; min-block-size: inherit; display: grid; place-content: center; justify-items: center; gap: var(--spacing-3); padding-inline: var(--spacing-6); text-align: center; }
.community__wordmark { color: var(--color-brand, var(--color-accent)); }
.community__wordmark :deep(svg) { width: auto; height: 56px; display: block; }
.community__wall-content a { color: var(--color-text-secondary); text-decoration: underline; }
.community__contributions { display: grid; grid-template-columns: 1fr 2fr; align-items: start; gap: var(--spacing-6); }
.community__steps { display: grid; gap: var(--spacing-5); padding: 0; margin-block: var(--spacing-5) 0; list-style: none; }
.community__steps li { display: grid; grid-template-columns: 28px 1fr; align-items: start; gap: var(--spacing-3); }
.community__steps li > span { color: var(--color-text-secondary); font-variant-numeric: tabular-nums; }
.community__paths { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--spacing-4); }
.community__path { display: flex; flex-direction: column; gap: var(--spacing-1); padding: var(--spacing-5); border-radius: var(--radius-container); color: var(--color-text-primary); background: var(--astryx-marketing-feature-card-bg, var(--color-background-muted)); text-decoration: none; overflow: hidden; }
.community__path:hover h3 { text-decoration: underline; }
.community__path img { display: block; inline-size: calc(100% + 2 * var(--spacing-5)); block-size: clamp(110px, 14vw, 180px); object-fit: cover; object-position: center top; margin-block: auto calc(-1 * var(--spacing-5)); margin-inline: calc(-1 * var(--spacing-5)); padding-block-start: var(--spacing-4); }
.community__resources { display: grid; gap: var(--spacing-8); }
.community__resources ul { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--spacing-2) var(--spacing-6); padding: 0; margin-block: var(--spacing-3) 0; list-style: none; }
.community__resources li a { display: flex; align-items: center; gap: var(--spacing-3); color: var(--color-text-primary); text-decoration: none; border-radius: var(--radius-element); padding: var(--spacing-2); }
.community__resources li a:hover { background: var(--color-background-muted); }
.community__resources li a > span:last-child { display: grid; gap: var(--spacing-1); }
.community__resources li a > span:last-child span { color: var(--color-text-secondary); }
.community__resource-icon { display: grid; place-items: center; inline-size: 36px; block-size: 36px; flex: none; border-radius: var(--radius-element); background: var(--color-background-muted); }
@media (max-width: 900px) {
  .community__contributions { grid-template-columns: 1fr; }
  .community__resources ul { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .community__paths, .community__resources ul { grid-template-columns: 1fr; }
}
</style>
