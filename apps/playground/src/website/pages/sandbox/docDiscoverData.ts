// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 (MIT).

type Category = 'All' | 'Components' | 'Patterns' | 'Templates' | 'Tools';
export const CATEGORIES: Category[] = [
  'All',
  'Components',
  'Patterns',
  'Templates',
  'Tools',
];

interface DiscoverItem {
  name: string;
  description: string;
  category: Category;
  author: string;
  downloads: string;
  tags: string[];
}

export const ITEMS: DiscoverItem[] = [
  {
    name: 'DataTable',
    description:
      'Full-featured data table with sorting, filtering, pagination, and row selection.',
    category: 'Components',
    author: 'Astryx Core',
    downloads: '12.4k',
    tags: ['table', 'data', 'filtering'],
  },
  {
    name: 'FormBuilder',
    description:
      'Declarative form composition with built-in validation and error handling.',
    category: 'Patterns',
    author: 'Astryx Core',
    downloads: '8.2k',
    tags: ['form', 'validation', 'input'],
  },
  {
    name: 'Dashboard',
    description:
      'Pre-built dashboard template with sidebar nav, stats cards, and chart areas.',
    category: 'Templates',
    author: 'Astryx Team',
    downloads: '6.7k',
    tags: ['dashboard', 'layout', 'analytics'],
  },
  {
    name: 'Theme Editor',
    description:
      'Visual editor for customizing and previewing Astryx design tokens in real-time.',
    category: 'Tools',
    author: 'Astryx Team',
    downloads: '3.1k',
    tags: ['theme', 'tokens', 'preview'],
  },
  {
    name: 'NavigationShell',
    description:
      'App shell with sidebar, top nav, breadcrumbs, and responsive collapse.',
    category: 'Components',
    author: 'Astryx Core',
    downloads: '9.8k',
    tags: ['navigation', 'shell', 'layout'],
  },
  {
    name: 'CommandPalette',
    description:
      'Keyboard-driven command palette for quick actions and search.',
    category: 'Components',
    author: 'Astryx Labs',
    downloads: '4.5k',
    tags: ['search', 'keyboard', 'shortcuts'],
  },
  {
    name: 'Auth Flow',
    description:
      'Complete authentication flow with login, registration, and password reset pages.',
    category: 'Templates',
    author: 'Astryx Team',
    downloads: '5.3k',
    tags: ['auth', 'login', 'security'],
  },
  {
    name: 'CRUD Pattern',
    description:
      'Create-Read-Update-Delete pattern with modals, toasts, and confirmation dialogs.',
    category: 'Patterns',
    author: 'Astryx Core',
    downloads: '7.1k',
    tags: ['crud', 'modal', 'data'],
  },
  {
    name: 'Vibe Tester',
    description:
      'AI-powered tool for testing component usage and validating design system adherence.',
    category: 'Tools',
    author: 'Astryx Labs',
    downloads: '2.8k',
    tags: ['ai', 'testing', 'quality'],
  },
  {
    name: 'MegaMenu',
    description:
      'Full-width dropdown navigation menu with sections, icons, and featured content.',
    category: 'Components',
    author: 'Astryx Core',
    downloads: '5.9k',
    tags: ['navigation', 'menu', 'dropdown'],
  },
  {
    name: 'Settings Page',
    description:
      'Settings template with tabbed sections, form fields, and save/cancel actions.',
    category: 'Templates',
    author: 'Astryx Team',
    downloads: '4.0k',
    tags: ['settings', 'form', 'tabs'],
  },
  {
    name: 'Empty States',
    description:
      'Reusable empty state patterns with illustrations, CTAs, and guidance text.',
    category: 'Patterns',
    author: 'Astryx Core',
    downloads: '3.6k',
    tags: ['empty', 'placeholder', 'onboarding'],
  },
];

export const CATEGORY_BADGE_VARIANT: Record<
  string,
  'blue' | 'purple' | 'teal' | 'orange'
> = {
  Components: 'blue',
  Patterns: 'purple',
  Templates: 'teal',
  Tools: 'orange',
};
