// Copyright (c) Meta Platforms, Inc. and affiliates.

import {createDiffFile, parseUnifiedDiff} from '@syntrofic/lab';

const PATCH = `diff --git a/src/cart/total.ts b/src/cart/total.ts
index 4c1a2b7..9e0f3d1 100644
--- a/src/cart/total.ts
+++ b/src/cart/total.ts
@@ -1,16 +1,18 @@
 import type {CartItem} from './types';
+import {roundCurrency} from '../money';
 
 /**
- * Sum the price of every item in the cart.
+ * Sum the price of every item in the cart, applying the discount once
+ * after the subtotal so rounding errors do not compound per item.
  */
-export function cartTotal(items: CartItem[], discount = 0) {
-  let total = 0;
-  for (const item of items) {
-    total += item.price * item.quantity * (1 - discount);
-  }
-  return total;
+export function cartTotal(items: CartItem[], discount = 0): number {
+  const subtotal = items.reduce(
+    (sum, item) => sum + item.price * item.quantity,
+    0,
+  );
+  return roundCurrency(subtotal * (1 - discount));
 }
 
 export function isEmpty(items: CartItem[]) {
   return items.length === 0;
 }
@@ -40,7 +42,7 @@ export function formatTotal(total: number, currency: string) {
   const formatter = new Intl.NumberFormat(undefined, {
     style: 'currency',
     currency,
-    maximumFractionDigits: 3,
+    maximumFractionDigits: 2,
   });
   return formatter.format(total);
 }
diff --git a/src/money.ts b/src/money.ts
new file mode 100644
index 0000000..b3f1c2e
--- /dev/null
+++ b/src/money.ts
@@ -0,0 +1,4 @@
+/** Round to whole cents. */
+export function roundCurrency(value: number): number {
+  return Math.round(value * 100) / 100;
+}
diff --git a/src/cart/legacy.ts b/src/cart/legacyTotals.ts
similarity index 100%
rename from src/cart/legacy.ts
rename to src/cart/legacyTotals.ts
diff --git a/public/receipt.png b/public/receipt.png
index 1f2e3d4..5a6b7c8 100644
Binary files a/public/receipt.png and b/public/receipt.png differ
`;

export const FILES = parseUnifiedDiff(PATCH);
function requireFile(files: ReturnType<typeof parseUnifiedDiff>) {
  const [file] = files;
  if (!file) throw new Error('Expected the story patch to contain a file.');
  return file;
}

export const TOTAL_FILE = requireFile(FILES);

export const LONG_LINE_FILE =
  requireFile(parseUnifiedDiff(`diff --git a/src/cart/discounts.ts b/src/cart/discounts.ts
--- a/src/cart/discounts.ts
+++ b/src/cart/discounts.ts
@@ -1,4 +1,4 @@
 import type {CartItem} from './types';
-export const discountFor = (item: CartItem, rules: ReadonlyArray<{sku: string; percent: number}>) => rules.find(rule => rule.sku === item.sku)?.percent ?? 0;
+export const discountFor = (item: CartItem, rules: ReadonlyArray<{sku: string; percent: number; expiresAt?: number}>) => rules.find(rule => rule.sku === item.sku && (rule.expiresAt == null || rule.expiresAt > Date.now()))?.percent ?? 0;
 
 export const NO_DISCOUNT = 0;
`));

export const flagsFile = createDiffFile({
  path: 'config/flags.yaml',
  oldValue: [
    'flags:',
    '  checkout_v2: false',
    '  dark_mode: true',
    '  search_suggestions: false',
    '  # owner: payments',
    '  retries: 3',
  ].join('\n'),
  newValue: [
    'flags:',
    '  checkout_v2: true',
    '  dark_mode: true',
    '  search_suggestions: false',
    '  # owner: payments',
    '  retries: 5',
    '  timeout_ms: 2000',
  ].join('\n'),
});

export function createLargeChange() {
  return createDiffFile({
    path: 'src/generated/schema.ts',
    oldValue: [
      '// Generated file. Do not edit.',
      ...Array.from(
        {length: 6000},
        (_, i) => `export const field${i} = 'v1-${i}';`,
      ),
      'export default {};',
    ].join('\n'),
    newValue: [
      '// Generated file. Do not edit.',
      ...Array.from(
        {length: 6000},
        (_, i) => `export const field${i} = 'v2-${i}';`,
      ),
      'export default {};',
    ].join('\n'),
  });
}
