// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type Component, type CSSProperties, type VNodeChild} from 'vue';
import type {DefinedTheme} from '@syntrofic/core/theme';
import './layoutStoryPresentation.css';

export const neutralTheme: DefinedTheme = {name: 'neutral', tokens: {}, __built: true};
export const stoneTheme: DefinedTheme = {name: 'stone', tokens: {}, __built: true};

type NativeBindings = {class?: string; style?: CSSProperties};
type StylePart = NativeBindings | CSSProperties | false | undefined;

export function styleProps(...parts: StylePart[]) {
  const classes: string[] = [];
  const styles: CSSProperties[] = [];
  for (const part of parts) {
    if (!part) continue;
    if ('class' in part || 'style' in part) {
      const binding = part as NativeBindings;
      if (binding.class) classes.push(binding.class);
      if (binding.style) styles.push(binding.style);
    } else {
      styles.push(part as CSSProperties);
    }
  }
  return {class: classes.join(' ') || undefined, style: Object.assign({}, ...styles)};
}

/** Apply default slots to Vue component children and native children to HTML. */
export function view(tag: string | Component, props: Record<string, unknown> | null = null, children?: VNodeChild[]) {
  if (typeof tag === 'string') return h(tag, props, children);
  return h(tag, props, children ? {default: () => children} : undefined);
}

export const styles = {
  // Story wrapper styles
  pageWrapper: {
    height: '500px',
    backgroundColor: 'var(--color-background-body)',
    padding: 'var(--spacing-4)',
  },
  pageWrapperTall: {
    height: '600px',
  },
  storySection: {
    padding: 'var(--spacing-4)',
    backgroundColor: 'var(--color-background-body)',
  },
  // Typography
  heading: {
    margin: 0,
    fontFamily: 'var(--font-family-body)',
    fontSize: '18px',
    fontWeight: 600,
    color: 'var(--color-text-primary)',
  },
  subheading: {
    margin: 0,
    fontFamily: 'var(--font-family-body)',
    fontSize: '14px',
    fontWeight: 500,
    color: 'var(--color-text-secondary)',
  },
  bodyText: {
    margin: 0,
    fontFamily: 'var(--font-family-body)',
    fontSize: '14px',
    lineHeight: 1.5,
    color: 'var(--color-text-secondary)',
  },
  // Panel content
  navItem: {
    padding: `var(--spacing-2) var(--spacing-3)`,
    borderRadius: '6px',
    cursor: 'pointer',
    color: 'var(--color-text-primary)',
    fontFamily: 'var(--font-family-body)',
    fontSize: '14px',
  },
  navItemActive: {
    color: 'var(--color-text-accent)',
  },
  // Content placeholder
  placeholder: {
    backgroundColor: 'var(--color-background-gray)',
    borderRadius: '8px',
    padding: 'var(--spacing-4)',
    color: 'var(--color-text-secondary)',
    fontFamily: 'var(--font-family-body)',
    fontSize: '14px',
  },
  // Full bleed placeholder (no radius, no padding)
  placeholderFullBleed: {
    backgroundColor: 'var(--color-background-gray)',
    padding: 'var(--spacing-4)',
    color: 'var(--color-text-secondary)',
    fontFamily: 'var(--font-family-body)',
    fontSize: '14px',
    minHeight: '100px',
  },
  sectionLabel: {
    margin: `0 0 var(--spacing-2) 0`,
    fontFamily: 'var(--font-family-body)',
    fontSize: '12px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'var(--color-text-secondary)',
  },
  // Demo container styling to visualize bounds
  demoContainer: {
    backgroundColor: 'var(--color-background-card)',
    borderRadius: 'var(--radius-container)',
    boxShadow: 'var(--shadow-low)',
  },
  // Demo sizing for outer padding story
  demoSize: {
    width: '300px',
    height: '220px',
  },
  // contentWidth demo containers
  cwContainer: {
    borderWidth: '2px',
    borderStyle: 'dashed',
    borderColor: 'var(--color-border)',
    borderRadius: 'var(--radius-container)',
    overflow: 'hidden',
  },
  wideFrame: {
    inlineSize: '2400px',
  },
  cwContainerMatrix: {
    height: '240px',
  },
  scrollbarProbeContent: {
    scrollbarGutter: 'stable',
  },
  cwContainer900: {
    width: '900px',
  },
  cwContainer1200: {
    width: '1200px',
  },
  cwContainer350: {
    width: '350px',
  },
  cwContainer1000: {
    width: '1000px',
  },
  cwContainer640: {
    width: '640px',
  },
  cwContainer400: {
    width: '400px',
  },
  insetFrame: {
    width: '360px',
    height: '200px',
  },
  navItemClass: {class: 'layout-story-nav-item'},
  navItemActiveClass: {class: 'layout-story-nav-item--active'},
} satisfies Record<string, StylePart>;

export const nestedStyles = {
  frame390: {
    width: '390px',
    height: '360px',
  },
  frame960: {
    width: '960px',
    height: '360px',
  },
  frame320: {
    width: '320px',
  },
} satisfies Record<string, CSSProperties>;
