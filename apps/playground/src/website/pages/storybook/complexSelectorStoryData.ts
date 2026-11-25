// Copyright (c) Meta Platforms, Inc. and affiliates.

type Fruit = 'Apple' | 'Pear' | 'Peach' | 'Plum';
type Ripeness = 'Crisp' | 'Tender' | 'Juicy' | 'Peak';

export type FruitValue = {
  fruit: Fruit;
  ripeness: Ripeness;
};

export const fruits: Array<{
  id: Fruit;
  emoji: string;
  description: string;
}> = [
  {id: 'Apple', emoji: '🍎', description: 'Bright and balanced'},
  {id: 'Pear', emoji: '🍐', description: 'Soft floral sweetness'},
  {id: 'Peach', emoji: '🍑', description: 'Round summer flavor'},
  {id: 'Plum', emoji: '🟣', description: 'Jammy and tart'},
];

export const ripenessLevels: Array<{
  id: Ripeness;
  shortLabel: string;
  description: string;
}> = [
  {id: 'Crisp', shortLabel: 'C', description: 'Snappy bite'},
  {id: 'Tender', shortLabel: 'T', description: 'Easy bite'},
  {id: 'Juicy', shortLabel: 'J', description: 'Full juice'},
  {id: 'Peak', shortLabel: 'P', description: 'Most intense'},
];

export type DestinationValue = {
  id: string;
  label: string;
  path: string;
};

export interface DestinationNode {
  id: string;
  label: string;
  path: string;
  kind: 'folder' | 'space' | 'team';
  isExpanded?: boolean;
  children?: DestinationNode[];
}

export const destinationTree: DestinationNode[] = [
  {
    id: 'workspace',
    label: 'Workspace',
    path: '/Workspace',
    kind: 'space',
    children: [
      {
        id: 'workspace-research',
        label: 'Research',
        path: '/Workspace/Research',
        kind: 'folder',
        children: [
          {
            id: 'workspace-research-field-notes',
            label: 'Field notes',
            path: '/Workspace/Research/Field notes',
            kind: 'folder',
          },
          {
            id: 'workspace-research-interviews',
            label: 'Interviews',
            path: '/Workspace/Research/Interviews',
            kind: 'folder',
          },
        ],
      },
      {
        id: 'workspace-roadmap',
        label: 'Roadmap',
        path: '/Workspace/Roadmap',
        kind: 'folder',
      },
    ],
  },
  {
    id: 'teams',
    label: 'Teams',
    path: '/Teams',
    kind: 'space',
    children: [
      {
        id: 'teams-design-systems',
        label: 'Design systems',
        path: '/Teams/Design systems',
        kind: 'team',
        children: [
          {
            id: 'teams-design-systems-components',
            label: 'Components',
            path: '/Teams/Design systems/Components',
            kind: 'folder',
          },
          {
            id: 'teams-design-systems-accessibility',
            label: 'Accessibility',
            path: '/Teams/Design systems/Accessibility',
            kind: 'folder',
          },
        ],
      },
      {
        id: 'teams-growth',
        label: 'Growth',
        path: '/Teams/Growth',
        kind: 'team',
      },
    ],
  },
  {
    id: 'archive',
    label: 'Archive',
    path: '/Archive',
    kind: 'space',
    children: [
      {
        id: 'archive-2025',
        label: '2025 projects',
        path: '/Archive/2025 projects',
        kind: 'folder',
      },
    ],
  },
];

export const categoryTree: DestinationNode[] = [
  {
    id: 'produce',
    label: 'Produce',
    path: 'Produce',
    kind: 'space',
    children: [
      {
        id: 'produce-fruit',
        label: 'Fruit',
        path: 'Produce / Fruit',
        kind: 'folder',
        children: [
          {
            id: 'produce-fruit-citrus',
            label: 'Citrus',
            path: 'Produce / Fruit / Citrus',
            kind: 'folder',
          },
          {
            id: 'produce-fruit-stone',
            label: 'Stone fruit',
            path: 'Produce / Fruit / Stone fruit',
            kind: 'folder',
          },
        ],
      },
      {
        id: 'produce-vegetables',
        label: 'Vegetables',
        path: 'Produce / Vegetables',
        kind: 'folder',
      },
    ],
  },
  {
    id: 'pantry',
    label: 'Pantry',
    path: 'Pantry',
    kind: 'space',
    children: [
      {
        id: 'pantry-grains',
        label: 'Grains',
        path: 'Pantry / Grains',
        kind: 'folder',
      },
      {
        id: 'pantry-snacks',
        label: 'Snacks',
        path: 'Pantry / Snacks',
        kind: 'folder',
      },
    ],
  },
];
