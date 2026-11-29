// Official CLI theme showcase records.
export type ShowcaseBadgeVariant =
  | 'blue'
  | 'cyan'
  | 'green'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'teal'
  | 'yellow';

export interface ProductSpec {
  name: string;
  description: string;
  badge: string;
  badgeVariant: ShowcaseBadgeVariant;
}

export const DEFAULT_PRODUCTS: ProductSpec[] = [
  {
    name: 'Minimalist Watch',
    description: 'Clean design meets everyday durability.',
    badge: 'New',
    badgeVariant: 'blue',
  },
  {
    name: 'Wireless Headphones',
    description: 'Immersive sound, all-day comfort.',
    badge: 'Popular',
    badgeVariant: 'green',
  },
  {
    name: 'Canvas Backpack',
    description: 'Water-resistant canvas with a quiet, modern profile.',
    badge: 'Limited',
    badgeVariant: 'yellow',
  },
];


interface ActivityRow {
  id: string;
  kind: 'order' | 'refund';
  label: string;
  detail: string;
  amount: number;
}

export const ACTIVITY: ActivityRow[] = [
  {
    id: '1',
    kind: 'order',
    label: 'Order #1043',
    detail: 'Placed · 1:59 pm',
    amount: 248,
  },
  {
    id: '2',
    kind: 'refund',
    label: 'Order #1041',
    detail: 'Refunded · 12:40 pm',
    amount: -89,
  },
  {
    id: '3',
    kind: 'order',
    label: 'Order #1040',
    detail: 'Placed · 10:30 am',
    amount: 156,
  },
  {
    id: '4',
    kind: 'order',
    label: 'Order #1038',
    detail: 'Placed · 9:11 am',
    amount: 412,
  },
  {
    id: '5',
    kind: 'order',
    label: 'Order #1037',
    detail: 'Placed · 8:42 am',
    amount: 95,
  },
];


type TagSpec = {label: string; variant: ShowcaseBadgeVariant};

export interface InventoryRow extends Record<string, unknown> {
  id: string;
  name: string;
  meta: string;
  available: number;
  location: string;
  /** Optional category supplied by a preview's inventory fixtures. */
  category?: string;
  tags: TagSpec[];
  imageKey?: string;
  thumbnailFallback: string;
  selected: boolean;
}

export const DEFAULT_INVENTORY: InventoryRow[] = [
  {
    id: 'a',
    name: 'Minimalist Watch',
    meta: 'Stainless steel, sapphire crystal',
    available: 42,
    location: 'Aisle 3',
    category: 'Wearables',
    tags: [{label: 'New', variant: 'blue'}],
    imageKey: 'watch',
    thumbnailFallback: 'M',
    selected: false,
  },
  {
    id: 'b',
    name: 'Wireless Headphones',
    meta: 'ANC, 30hr battery',
    available: 128,
    location: 'Aisle 1',
    category: 'Audio',
    tags: [{label: 'Popular', variant: 'green'}],
    imageKey: 'headphones',
    thumbnailFallback: 'W',
    selected: true,
  },
  {
    id: 'c',
    name: 'Canvas Backpack',
    meta: 'Water-resistant, 25L',
    available: 63,
    location: 'Aisle 2',
    category: 'Bags',
    tags: [{label: 'Limited', variant: 'yellow'}],
    imageKey: 'backpack',
    thumbnailFallback: 'C',
    selected: false,
  },
  {
    id: 'd',
    name: 'Leather Wallet',
    meta: 'Full-grain, RFID blocking',
    available: 15,
    location: 'Aisle 4',
    category: 'Wearables',
    tags: [{label: 'Leather', variant: 'yellow'}],
    imageKey: 'wallet',
    thumbnailFallback: 'L',
    selected: true,
  },
  {
    id: 'e',
    name: 'Travel Tumbler',
    meta: 'Vacuum insulated, 16oz',
    available: 87,
    location: 'Aisle 5',
    category: 'Drinkware',
    tags: [{label: 'Drinkware', variant: 'green'}],
    imageKey: 'tumbler',
    thumbnailFallback: 'T',
    selected: false,
  },
  {
    id: 'f',
    name: 'Linen Throw',
    meta: 'Heavyweight, oat',
    available: 24,
    location: 'Aisle 6',
    category: 'Home',
    tags: [{label: 'Home', variant: 'orange'}],
    imageKey: 'throw_',
    thumbnailFallback: 'L',
    selected: true,
  },
];

export const LOW_STOCK_THRESHOLD = 25;

