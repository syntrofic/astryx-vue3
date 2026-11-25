// Official CLI page editor sample.
export type BlockType =
  'hero' | 'text' | 'image' | 'button' | 'cards' | 'features' | 'cta';

export interface Block {
  id: string;
  type: BlockType;
  label: string;
  props: Record<string, unknown>;
}

export type ViewportSize = 'desktop' | 'tablet' | 'phone';

export type Transaction = {
  id: string;
  name: string;
  category: string;
  date: string;
  amount: string;
  isPositive?: boolean;
};


export const VIEWPORT_MAX: Record<ViewportSize, number> = {
  desktop: 960,
  tablet: 768,
  phone: 375,
};


export const DEFAULT_BLOCKS: Block[] = [
  {
    id: '2',
    type: 'features',
    label: 'Recent Transactions',
    props: {
      heading: 'Recent Transactions',
      description: 'Your latest account activity.',
      items: [
        {
          id: 't1',
          name: 'Blue Bottle Coffee',
          category: 'Food & Drink',
          date: 'Today, 10:24 AM',
          amount: '-$6.50',
        },
        {
          id: 't2',
          name: 'Whole Foods Market',
          category: 'Groceries',
          date: 'Yesterday',
          amount: '-$142.30',
        },
        {
          id: 't3',
          name: 'Stripe Payout',
          category: 'Income',
          date: 'Oct 12',
          amount: '+$4,200.00',
          isPositive: true,
        },
        {
          id: 't4',
          name: 'Uber Technologies',
          category: 'Transport',
          date: 'Oct 11',
          amount: '-$24.10',
        },
        {
          id: 't5',
          name: 'Netflix Subscription',
          category: 'Entertainment',
          date: 'Oct 10',
          amount: '-$19.99',
        },
      ],
    },
  },
  {
    id: '3',
    type: 'text',
    label: 'Syncing State',
    props: {
      heading: 'Syncing your accounts',
      description:
        "We're pulling in your latest transactions.\nThis usually takes a few seconds.",
      buttonLabel: 'Cancel',
    },
  },
  {
    id: '4',
    type: 'cta',
    label: 'Trust Notice',
    props: {
      heading: 'Adding devices from people you trust',
      description:
        "When you approve a request, you grant someone full access to your account. They'll be able to change reservations and send messages on your behalf.",
    },
  },
];

export function defaultProps(type: BlockType): Record<string, unknown> {
  switch (type) {
    case 'hero':
      return {
        heading: 'New Hero',
        subheading: 'Subtitle goes here',
        buttonLabel: 'Click Me',
        alignment: 'center',
      };
    case 'text':
      return {content: 'Enter your text here.'};
    case 'image':
      return {};
    case 'button':
      return {label: 'Button', variant: 'primary', size: 'md'};
    case 'cards':
      return {
        cards: [
          {
            title: 'Pricing',
            description: 'Flexible plans for every team size.',
          },
          {
            title: 'Support',
            description: 'Get help whenever you need it.',
          },
        ],
      };
    case 'features':
      return {
        heading: 'Activity',
        description: '',
        items: [
          {
            id: 't1',
            name: 'New Item',
            category: 'General',
            date: 'Today',
            amount: '$0.00',
          },
        ],
      };
    case 'cta':
      return {
        heading: 'Call to Action',
        description: 'Description text',
        primaryLabel: 'Primary',
        secondaryLabel: 'Secondary',
      };
  }
}

