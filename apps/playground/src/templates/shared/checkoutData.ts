// Data transcribed from the CLI checkout pages.
export const MONTHS = [
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
  '12',
];

export const YEARS = Array.from({length: 12}, (_, i) => String(2025 + i));

export const ALL_US_STATES = [
  'Alabama',
  'Alaska',
  'Arizona',
  'Arkansas',
  'California',
  'Colorado',
  'Connecticut',
  'Delaware',
  'Florida',
  'Georgia',
  'Hawaii',
  'Idaho',
  'Illinois',
  'Indiana',
  'Iowa',
  'Kansas',
  'Kentucky',
  'Louisiana',
  'Maine',
  'Maryland',
  'Massachusetts',
  'Michigan',
  'Minnesota',
  'Mississippi',
  'Missouri',
  'Montana',
  'Nebraska',
  'Nevada',
  'New Hampshire',
  'New Jersey',
  'New Mexico',
  'New York',
  'North Carolina',
  'North Dakota',
  'Ohio',
  'Oklahoma',
  'Oregon',
  'Pennsylvania',
  'Rhode Island',
  'South Carolina',
  'South Dakota',
  'Tennessee',
  'Texas',
  'Utah',
  'Vermont',
  'Virginia',
  'Washington',
  'West Virginia',
  'Wisconsin',
  'Wyoming',
];

export const STEPS = [
  {label: 'Cart', icon: 'CartIcon'},
  {label: 'Shipping', icon: 'LocationIcon'},
  {label: 'Delivery', icon: 'ShippingIcon'},
  {label: 'Payment', icon: 'CreditCardIcon'},
];

export const CART_ITEMS = [
  {
    id: 'mug',
    name: 'Speckled Stoneware Mug',
    variant: 'Hand-thrown · 12 oz',
    price: 78,
    qty: 2,
    src: '/template-assets/light-product-1.png',
    isLimited: false,
  },
  {
    id: 'plate',
    name: 'Stoneware Dinner Plate',
    variant: 'Reactive glaze · 10 in',
    price: 72,
    qty: 1,
    src: '/template-assets/light-product-4.png',
    isLimited: false,
  },
  {
    id: 'bowl',
    name: 'Cereal Bowl',
    variant: 'Speckled clay · 6 in',
    price: 80,
    qty: 1,
    src: '/template-assets/light-product-5.png',
    isLimited: true,
  },
];

export const COUNTRIES = [
  {value: 'us', label: 'United States'},
  {value: 'ca', label: 'Canada'},
  {value: 'uk', label: 'United Kingdom'},
];

export const US_STATES = [
  'California',
  'Illinois',
  'Massachusetts',
  'New York',
  'Oregon',
  'Texas',
  'Washington',
];

export const DELIVERY_OPTIONS = [
  {
    value: 'standard',
    label: 'Standard',
    window: '3–7 business days',
    price: 4.95,
  },
  {
    value: 'expedited',
    label: 'Expedited',
    window: '1–2 business days',
    price: 9.95,
  },
  {
    value: 'overnight',
    label: 'Overnight',
    window: 'Next business day by 5pm',
    price: 24.95,
  },
];

export const PROMOS: Record<string, {label: string; rate: number}> = {
  WELCOME10: {label: 'WELCOME10 · 10% off', rate: 0.1},
  CLAY20: {label: 'CLAY20 · 20% off', rate: 0.2},
};

export const TAX_RATE = 0.08;

export const FREE_SHIPPING_THRESHOLD = 300;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const POSTAL_CODE_RULES: Record<
  string,
  {label: string; placeholder: string; pattern: RegExp; error: string}
> = {
  us: {
    label: 'ZIP code',
    placeholder: '10001',
    pattern: /^\d{5}(?:-\d{4})?$/,
    error: 'Enter a 5-digit ZIP code, with an optional 4-digit suffix.',
  },
  ca: {
    label: 'Postal code',
    placeholder: 'K1A 0B1',
    pattern:
      /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ -]?\d[ABCEGHJ-NPRSTV-Z]\d$/i,
    error: 'Enter a Canadian postal code, for example K1A 0B1.',
  },
  uk: {
    label: 'Postcode',
    placeholder: 'SW1A 1AA',
    pattern: /^(?:GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/i,
    error: 'Enter a UK postcode, for example SW1A 1AA.',
  },
};

export const paymentItems = CART_ITEMS.map(item => ({...item, qty: 1}));

export const money = (amount: number) => `$${amount.toFixed(2)}`;

export function emptyAddress() {
  return {
    email: '', firstName: '', lastName: '', address: '', apartment: '', city: '',
    state: '' as string | null, postalCode: '', country: 'us' as string | null, phone: '',
  };
}
export type CheckoutAddress = ReturnType<typeof emptyAddress>;

export interface CardDetails {
  number: string;
  name: string;
  expiry: string;
  month: string | null;
  year: string | null;
  cvc: string;
}

export const emptyCard = (): CardDetails => ({number: '', name: '', expiry: '', month: '', year: '', cvc: ''});

export function errorStatus(message: string | undefined) {
  return message ? {type: 'error' as const, message} : undefined;
}

export function addressErrors(address: CheckoutAddress, mode: 'payment' | 'wizard' | 'billing'): Record<string, string> {
  const errors: Record<string, string> = {};
  if (mode !== 'billing') {
    if (mode === 'wizard' ? !EMAIL_PATTERN.test(address.email) : !address.email.trim()) {
      errors.email = mode === 'wizard' ? 'Enter an email address for order updates.' : 'Required';
    }
    if (!address.firstName.trim()) errors.firstName = 'Required';
    if (!address.lastName.trim()) errors.lastName = 'Required';
  }
  if (!address.address.trim()) errors.address = 'Required';
  if (!address.city.trim()) errors.city = 'Required';
  if ((mode !== 'wizard' || address.country === 'us') && !address.state) errors.state = 'Required';
  const rule = POSTAL_CODE_RULES[address.country ?? 'us'] ?? POSTAL_CODE_RULES.us;
  if (mode === 'wizard' && rule && !rule.pattern.test(address.postalCode.trim())) errors.postalCode = rule.error;
  else if (!address.postalCode.trim()) errors.postalCode = 'Required';
  if (mode === 'payment' && !address.phone.trim()) errors.phone = 'Required';
  return errors;
}

export function cardErrors(card: CardDetails, splitExpiry: boolean): Record<string, string> {
  const errors: Record<string, string> = {};
  if (splitExpiry) {
    if (!card.number.trim()) errors.cardNumber = 'Required';
    if (!card.name.trim()) errors.cardName = 'Required';
    if (!card.month) errors.month = 'Required';
    if (!card.year) errors.year = 'Required';
    if (!card.cvc.trim()) errors.cvc = 'Required';
  } else {
    if (!/^\d{15,19}$/.test(card.number.replace(/\s/g, ''))) errors.cardNumber = 'Enter the full card number.';
    if (!card.name.trim()) errors.cardName = 'Enter the name printed on the card.';
    if (!/^(0[1-9]|1[0-2])\s?\/\s?\d{2}$/.test(card.expiry.trim())) errors.expiry = 'Use MM/YY.';
    if (!/^\d{3,4}$/.test(card.cvc.trim())) errors.cvc = '3 or 4 digits.';
  }
  return errors;
}
