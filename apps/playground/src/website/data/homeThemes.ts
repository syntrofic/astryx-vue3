// Theme order, product names, reward totals and accent families from the public Astryx homepage.
import type {DefinedTheme} from '@syntrofic/core/theme';
import {astryxTheme} from '../theme';

type HeroProduct = {name: string; description?: string; image?: string};
type HeroTheme = {
  label: string;
  theme: DefinedTheme;
  dark?: boolean;
  accent: [string, string, string];
  main: HeroProduct;
  feature: HeroProduct;
  mini: HeroProduct;
  member: string;
  points: number;
  total: number;
};

const publishedTheme = (name: string): DefinedTheme => ({name, __built: true, tokens: {}});

export const HOME_THEME_INTERVAL = 4500;
export const HOME_THEMES: readonly HeroTheme[] = [
  {
    label: 'Astryx', theme: astryxTheme, accent: ['yellow', 'yellow', 'pink'],
    main: {name: 'Minimalist watch', description: 'Clean design, everyday durability.', image: '/website/hero/neutral-watch.webp'},
    feature: {name: 'Wireless headphones', image: '/website/hero/neutral-headphones.webp'},
    mini: {name: 'Canvas backpack', description: 'Water-resistant.', image: '/website/hero/neutral-backpack.webp'},
    member: 'Ami Pena', points: 7, total: 8,
  },
  {
    label: 'Matcha', theme: publishedTheme('matcha'), accent: ['green', 'cyan', 'yellow'],
    main: {name: 'Matcha', description: 'Ceremonial matcha with chilled milk.', image: '/website/hero/matcha-watch.webp'},
    feature: {name: 'Strawberry matcha', image: '/website/hero/matcha-headphones.webp'},
    mini: {name: 'Ube matcha', description: 'Matcha with purple yam and cream.', image: '/website/hero/matcha-tumbler.webp'},
    member: 'Ami Pena', points: 7, total: 8,
  },
  {
    label: 'Butter', theme: publishedTheme('butter'), accent: ['yellow', 'yellow', 'orange'],
    main: {name: 'Butter croissant', description: 'Golden croissant with flaky layers.', image: '/website/hero/butter-watch.webp'},
    feature: {name: 'Belgian waffle', image: '/website/hero/butter-backpack.webp'},
    mini: {name: 'Pancakes', description: 'A tall stack with melting butter.', image: '/website/hero/butter-headphones.webp'},
    member: 'Ami Pena', points: 5, total: 9,
  },
  {
    label: 'Gothic', theme: publishedTheme('gothic'), dark: true, accent: ['purple', 'blue', 'teal'],
    main: {name: 'Sea holly', description: 'Preserved thistle with a blue bloom.', image: '/website/hero/gothic-watch.webp'},
    feature: {name: 'Garden rose', image: '/website/hero/gothic-headphones.webp'},
    mini: {name: 'Ranunculus', description: 'Soft mauve petals.', image: '/website/hero/gothic-backpack.webp'},
    member: 'Ami Pena', points: 7, total: 8,
  },
  {
    label: 'Y2K', theme: publishedTheme('y2k'), accent: ['pink', 'purple', 'blue'],
    main: {name: 'Phone', description: 'Shimmering flip phone with a multicolor display.', image: '/website/hero/y2k-watch.webp'},
    feature: {name: 'Glow star set', image: '/website/hero/y2k-headphones.webp'},
    mini: {name: 'Butterfly', description: 'Pastel chrome sticker.', image: '/website/hero/y2k-backpack.webp'},
    member: 'Ami Pena', points: 6, total: 8,
  },
];
