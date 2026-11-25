// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Storybook v0.7.17 (MIT).

import {defineComponent, h, type VNode} from 'vue';
import {Text} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const argOptions = {
  type: ['body', 'large', 'label', 'supporting', 'code'],
  size: ['default', '4xs', '3xs', '2xs', 'xsm', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl'],
  color: ['default', 'primary', 'secondary', 'disabled', 'placeholder', 'accent', 'inherit'],
  weight: ['default', 'normal', 'medium', 'semibold', 'bold'],
  display: ['inline', 'block'],
  textWrap: ['default', 'wrap', 'nowrap', 'balance', 'pretty'],
  wordBreak: ['default', 'break-word', 'break-all'],
  as: ['span', 'p', 'div', 'label'],
} as const;

const MANY_ROWS = Array.from(
  {length: 500},
  (_, index) =>
    `Row ${index + 1}: a cell label far wider than the column it has been given`,
);

const SampleText = defineComponent({
  inheritAttrs: false,
  props: {children: String},
  setup(props, {attrs}) {
    return () => h(Text, Object.fromEntries(Object.entries(attrs).filter(([, value]) => value !== 'default')), {
      default: () => props.children,
    });
  },
});
function sample(name: string, content: string, props: Record<string, unknown>): Fixture {
  return {
    name, view: SampleText,
    props: {children: content, as: 'span', color: 'default', display: 'inline', size: 'default', weight: 'default',
      maxLines: 0, textWrap: 'default', wordBreak: 'default', hasStrikethrough: false, hasCapsize: false,
      hasTabularNumbers: false, ...props},
    argOptions,
    fullscreenArgs: ['children', 'maxLines', 'hasStrikethrough', 'hasCapsize', 'hasTabularNumbers'],
  };
}

function composition(name: string, render: () => VNode): Fixture {
  return {name, view: defineComponent({name: `Text${name}`, setup: () => render})};
}

const stories: readonly Fixture[] = [
  sample('Body', 'Body text - the bulk of content (14px)', {type: 'body'}),
  sample('Large', 'Large text - emphasized content, quotes, descriptions (16px)', {type: 'large'}),
  sample('Label', 'Label text - form/chart/table labels (14px medium)', {type: 'label'}),
  sample('Supporting', 'Supporting text - helper text, supplemental info (12px, secondary color)', {type: 'supporting'}),
  sample('Code', 'const x = 1; // Inline code (14px monospace)', {type: 'code'}),
  composition('AllTypes', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '12px'}}, [
    h(Text, {type: "body"}, {default: () => "Body: The bulk of content (14px)"}),
    h(Text, {type: "large"}, {default: () => "Large: Emphasized content (16px)"}),
    h(Text, {type: "label"}, {default: () => "Label: Form/chart labels (14px medium)"}),
    h(Text, {type: "supporting"}, {default: () => "Supporting: Helper text (12px secondary)"}),
    h(Text, {type: "code"}, {default: () => "Code: const x = 1; (14px monospace)"}),
  ])),
  composition('ColorVariants', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '8px'}}, [
    h(Text, {type: "body", color: "primary"}, {default: () => "Primary color (default for body)"}),
    h(Text, {type: "body", color: "secondary"}, {default: () => "Secondary color"}),
    h(Text, {type: "body", color: "disabled"}, {default: () => "Disabled color"}),
    h(Text, {type: "body", color: "placeholder"}, {default: () => "Placeholder color"}),
    h(Text, {type: "body", color: "accent"}, {default: () => "Active color (accent)"}),
    h("div", {style: {color: 'purple'}}, [
      h(Text, {type: "body", color: "inherit"}, {default: () => "Inherit color (from parent)"}),
    ]),
  ])),
  composition('WeightVariants', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '8px'}}, [
    h(Text, {type: "body", weight: "normal"}, {default: () => "Normal weight (400)"}),
    h(Text, {type: "body", weight: "medium"}, {default: () => "Medium weight (500)"}),
    h(Text, {type: "body", weight: "semibold"}, {default: () => "Semibold weight (600)"}),
    h(Text, {type: "body", weight: "bold"}, {default: () => "Bold weight (700)"}),
  ])),
  composition('DisplayModes', () => h("div", null, [
    h("div", {style: {marginBottom: '16px'}}, [
      h(Text, {type: "body", display: "inline"}, {default: () => [
        "Inline text",
        ' ',
      ]}),
      h(Text, {type: "body", display: "inline"}, {default: () => [
        "flows together",
        ' ',
      ]}),
      h(Text, {type: "body", display: "inline"}, {default: () => "on the same line."}),
    ]),
    h("div", null, [
      h(Text, {type: "body", display: "block"}, {default: () => "Block text takes its own line."}),
      h(Text, {type: "body", display: "block"}, {default: () => "Each block is on a separate line."}),
    ]),
  ])),
  composition('SingleLineTruncation', () => h("div", {style: {width: '300px', border: '1px solid #ccc', padding: '12px'}}, [
    h(Text, {type: "body", maxLines: 1}, {default: () => "This is a very long text that will be truncated to a single line. Hover over it to see the full content in a tooltip."}),
  ])),
  composition('ManyTruncatedRows', () => h("div", {style: {width: '240px'}}, [
    MANY_ROWS.map(label => (
        h(Text, {key: label, type: "body", maxLines: 1}, {default: () => label})
      )),
  ])),
  composition('MultiLineTruncation', () => h("div", {style: {width: '300px', border: '1px solid #ccc', padding: '12px'}}, [
    h(Text, {type: "body", maxLines: 2}, {default: () => "This is a very long text that will be truncated to exactly two lines. When you hover over it, a tooltip will appear showing the full text content. This is useful for displaying preview text in cards and lists."}),
  ])),
  composition('TruncationWithoutTooltip', () => h("div", {style: {width: '300px', border: '1px solid #ccc', padding: '12px'}}, [
    h(Text, {type: "body", maxLines: 1, hasTruncateTooltip: false}, {default: () => "This text is truncated but has no tooltip on hover. Sometimes you don't want a tooltip."}),
  ])),
  composition('TruncationVariants', () => h("div", {style: { display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '300px', }}, [
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "1 Line:"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px'}}, [
        h(Text, {type: "body", maxLines: 1}, {default: () => "This is a very long text that will be truncated to one line with ellipsis."}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "2 Lines:"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px'}}, [
        h(Text, {type: "body", maxLines: 2}, {default: () => "This is a very long text that will be truncated to two lines. The second line will end with an ellipsis if the content is too long."}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "3 Lines:"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px'}}, [
        h(Text, {type: "body", maxLines: 3}, {default: () => "This is a very long text that will be truncated to three lines. It allows for more content to be shown but still limits the vertical space. The third line will end with an ellipsis."}),
      ]),
    ]),
  ])),
  composition('MultiLineTruncationTooltip', () => h("div", {style: { display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '280px', }}, [
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "maxLines=1 (always worked):"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px'}}, [
        h(Text, {type: "body", maxLines: 1}, {default: () => "This single-line text is long enough to be truncated with an ellipsis. Hover to see the full content in a tooltip."}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "maxLines=2 (was broken, now fixed):"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px'}}, [
        h(Text, {type: "body", maxLines: 2}, {default: () => "This two-line text should show a tooltip on hover when it overflows past two lines. Previously the tooltip never appeared because truncation was not detected. Now it works correctly."}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "maxLines=3 (was broken, now fixed):"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px'}}, [
        h(Text, {type: "body", maxLines: 3}, {default: () => "This three-line text has even more content to demonstrate that the fix works for any maxLines value greater than one. The tooltip should appear on hover showing the full untruncated text. Previously this was broken because the browser reported clamped dimensions."}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "maxLines=2, short text (no tooltip expected):"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px'}}, [
        h(Text, {type: "body", maxLines: 2}, {default: () => "Short text. No tooltip."}),
      ]),
    ]),
  ])),
  composition('WordBreakVariants', () => h("div", {style: {display: 'flex', gap: '16px', maxWidth: '600px'}}, [
    h("div", {style: {flex: 1}}, [
      h(Text, {type: "label", display: "block"}, {default: () => "break-word (default for multi-line):"}),
      h("div", {style: {width: '150px', border: '1px solid #ccc', padding: '8px'}}, [
        h(Text, {type: "body", maxLines: 2, wordBreak: "break-word"}, {default: () => "Thisisaverylongwordthatneedstobreakatwordlevel"}),
      ]),
    ]),
    h("div", {style: {flex: 1}}, [
      h(Text, {type: "label", display: "block"}, {default: () => "break-all (default for single-line):"}),
      h("div", {style: {width: '150px', border: '1px solid #ccc', padding: '8px'}}, [
        h(Text, {type: "body", maxLines: 2, wordBreak: "break-all"}, {default: () => "Thisisaverylongwordthatneedstobreakatanylevel"}),
      ]),
    ]),
  ])),
  composition('TextWrapVariants', () => h("div", {style: { display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '400px', }}, [
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "wrap (default):"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px', width: '200px'}}, [
        h(Text, {type: "body", textWrap: "wrap"}, {default: () => "This text wraps normally at word boundaries when it reaches the edge."}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "nowrap:"}),
      h("div", {style: { border: '1px solid #ccc', padding: '8px', width: '200px', overflow: 'hidden', }}, [
        h(Text, {type: "body", textWrap: "nowrap"}, {default: () => "This text does not wrap and will overflow its container."}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "balance:"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px', width: '200px'}}, [
        h(Text, {type: "body", textWrap: "balance"}, {default: () => "This text is balanced for better visual appearance across lines."}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "pretty:"}),
      h("div", {style: {border: '1px solid #ccc', padding: '8px', width: '200px'}}, [
        h(Text, {type: "body", textWrap: "pretty"}, {default: () => "This text uses pretty wrap to avoid orphans at the end of paragraphs."}),
      ]),
    ]),
  ])),
  sample('Strikethrough', 'This text has a strikethrough decoration', {type: 'body', hasStrikethrough: true}),
  composition('TabularNumbers', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '8px'}}, [
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "Without tabular numbers:"}),
      h("div", {style: {display: 'flex', flexDirection: 'column'}}, [
        h(Text, {type: "body"}, {default: () => "1,234.56"}),
        h(Text, {type: "body"}, {default: () => "99,999.99"}),
        h(Text, {type: "body"}, {default: () => "111.11"}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "With tabular numbers:"}),
      h("div", {style: {display: 'flex', flexDirection: 'column'}}, [
        h(Text, {type: "body", hasTabularNumbers: true}, {default: () => "1,234.56"}),
        h(Text, {type: "body", hasTabularNumbers: true}, {default: () => "99,999.99"}),
        h(Text, {type: "body", hasTabularNumbers: true}, {default: () => "111.11"}),
      ]),
    ]),
  ])),
  composition('Capsize', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "Without capsize (red border shows extra space):"}),
      h("div", {style: {border: '1px solid red', display: 'inline-block'}}, [
        h(Text, {type: "large"}, {default: () => "Regular text with line-height space"}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "With capsize (optically aligned):"}),
      h("div", {style: {border: '1px solid red', display: 'inline-block'}}, [
        h(Text, {type: "large", hasCapsize: true}, {default: () => "Capsize removes extra space"}),
      ]),
    ]),
  ])),
  composition('AsElements', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '8px'}}, [
    h(Text, {type: "body", as: "span"}, {default: () => "As span (default, inline)"}),
    h(Text, {type: "body", as: "p"}, {default: () => "As paragraph element"}),
    h(Text, {type: "body", as: "div"}, {default: () => "As div element"}),
    h(Text, {type: "body", as: "label"}, {default: () => "As label element"}),
  ])),
  composition('CardExample', () => h("div", {style: { maxWidth: '300px', padding: '16px', borderRadius: '8px', border: '1px solid #e0e0e0', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', }}, [
    h(Text, {type: "label", display: "block"}, {default: () => "Product Name"}),
    h(Text, {type: "body", maxLines: 2, display: "block"}, {default: () => "This is a product description that might be quite long and needs to be truncated after two lines to keep the card compact."}),
    h(Text, {type: "supporting", display: "block"}, {default: () => "Updated 5 minutes ago"}),
  ])),
  composition('MetricsExample', () => h("div", {style: {display: 'flex', gap: '24px'}}, [
    h("div", {style: {textAlign: 'start'}}, [
      h(Text, {type: "body", color: "secondary", display: "block"}, {default: () => "Revenue"}),
      h(Text, {type: "large", weight: "bold", hasTabularNumbers: true}, {default: () => "$1,234,567.89"}),
    ]),
    h("div", {style: {textAlign: 'start'}}, [
      h(Text, {type: "body", color: "secondary", display: "block"}, {default: () => "Users"}),
      h(Text, {type: "large", weight: "bold", hasTabularNumbers: true}, {default: () => "12,345"}),
    ]),
    h("div", {style: {textAlign: 'start'}}, [
      h(Text, {type: "body", color: "secondary", display: "block"}, {default: () => "Conversion"}),
      h(Text, {type: "large", weight: "bold", color: "accent", hasTabularNumbers: true}, {default: () => "23.4%"}),
    ]),
  ])),
  composition('FormLikeContext', () => h("div", {style: { maxWidth: '300px', display: 'flex', flexDirection: 'column', gap: '16px', }}, [
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "Section title as label"}),
      h(Text, {type: "body", display: "block"}, {default: () => "Body text provides the main content or instructions for this section."}),
      h(Text, {type: "supporting", display: "block"}, {default: () => "Supporting text adds extra context or constraints."}),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "Another section"}),
      h(Text, {type: "body", display: "block"}, {default: () => "These text types create a natural visual hierarchy without any additional styling."}),
      h(Text, {type: "supporting", color: "accent", display: "block"}, {default: () => "Active supporting text draws attention to important details."}),
    ]),
  ])),
];

export default stories;
