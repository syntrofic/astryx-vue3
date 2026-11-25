// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Storybook v0.7.17 (MIT).

import {defineComponent, h, type VNode} from 'vue';
import {Heading, Text, type HeadingProps} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const argOptions = {
  level: [1, 2, 3, 4, 5, 6],
  color: ['primary', 'secondary', 'disabled', 'placeholder', 'accent', 'inherit'],
  display: ['inline', 'block'],
  textWrap: ['default', 'wrap', 'nowrap', 'balance', 'pretty'],
  wordBreak: ['default', 'break-word', 'break-all'],
  accessibilityLevel: ['default', 1, 2, 3, 4, 5, 6],
} as const;

const SampleHeading = defineComponent({
  inheritAttrs: false,
  props: {children: String},
  setup(props, {attrs}) {
    return () => {
      const headingProps = Object.fromEntries(Object.entries(attrs).filter(([, value]) => value !== 'default'));
      return h(Heading, {...headingProps, level: attrs.level as HeadingProps['level']}, {
        default: () => props.children,
      });
    };
  },
});
function sample(name: string, content: string, props: Record<string, unknown>): Fixture {
  return {
    name, view: SampleHeading,
    props: {children: content, accessibilityLevel: 'default', color: 'primary', display: 'block', maxLines: 0,
      textWrap: 'default', wordBreak: 'default', hasStrikethrough: false, hasCapsize: false, ...props},
    argOptions,
    fullscreenArgs: ['children', 'maxLines', 'hasStrikethrough', 'hasCapsize'],
  };
}

function composition(name: string, render: () => VNode): Fixture {
  return {name, view: defineComponent({name: `Heading${name}`, setup: () => render})};
}

const stories: readonly Fixture[] = [
  sample('Level1', 'Heading Level 1 (24px)', {level: 1}),
  sample('Level2', 'Heading Level 2 (20px)', {level: 2}),
  sample('Level3', 'Heading Level 3 (17px)', {level: 3}),
  sample('Level4', 'Heading Level 4 (14px — base)', {level: 4}),
  sample('Level5', 'Heading Level 5 (12px)', {level: 5}),
  sample('Level6', 'Heading Level 6 (10px)', {level: 6}),
  composition('AllLevels', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
    h(Text, {type: "supporting", display: "block"}, {default: () => "Type scale: base=14px, ratio=1.2, h4 anchored to base. Sizes are computed from the geometric progression: size = base × ratio^step"}),
    h("div", {style: { display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px', }}, [
      h(Heading, {level: 1}, {default: () => "Heading 1 — 24px"}),
      h(Heading, {level: 2}, {default: () => "Heading 2 — 20px"}),
      h(Heading, {level: 3}, {default: () => "Heading 3 — 17px"}),
      h(Heading, {level: 4}, {default: () => "Heading 4 — 14px (base)"}),
      h(Heading, {level: 5}, {default: () => "Heading 5 — 12px"}),
      h(Heading, {level: 6}, {default: () => "Heading 6 — 10px"}),
    ]),
  ])),
  composition('ColorVariants', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '12px'}}, [
    h(Heading, {level: 2, color: "primary"}, {default: () => "Primary heading (default)"}),
    h(Heading, {level: 2, color: "secondary"}, {default: () => "Secondary heading"}),
    h(Heading, {level: 2, color: "disabled"}, {default: () => "Disabled heading"}),
    h(Heading, {level: 2, color: "placeholder"}, {default: () => "Placeholder heading"}),
    h(Heading, {level: 2, color: "accent"}, {default: () => "Active heading (accent)"}),
    h("div", {style: {color: 'purple'}}, [
      h(Heading, {level: 2, color: "inherit"}, {default: () => "Inherit heading (from parent)"}),
    ]),
  ])),
  composition('DisplayModes', () => h("div", null, [
    h("div", {style: {marginBottom: '16px'}}, [
      h(Heading, {level: 3, display: "inline"}, {default: () => [
        "Inline H3",
        ' ',
      ]}),
      h(Heading, {level: 3, display: "inline"}, {default: () => [
        "flows together",
        ' ',
      ]}),
      h(Heading, {level: 3, display: "inline"}, {default: () => "on the same line"}),
    ]),
    h("div", null, [
      h(Heading, {level: 3, display: "block"}, {default: () => "Block H3 (default)"}),
      h(Heading, {level: 3, display: "block"}, {default: () => "Each heading on its own line"}),
    ]),
  ])),
  composition('SingleLineTruncation', () => h("div", {style: {width: '300px', border: '1px solid #ccc', padding: '12px'}}, [
    h(Heading, {level: 2, maxLines: 1}, {default: () => "Very Long Heading That Will Be Truncated To One Line With Ellipsis"}),
  ])),
  composition('MultiLineTruncation', () => h("div", {style: {width: '300px', border: '1px solid #ccc', padding: '12px'}}, [
    h(Heading, {level: 2, maxLines: 2}, {default: () => "Very Long Heading That Will Be Truncated To Two Lines To Keep Card Layout Compact"}),
  ])),
  composition('AccessibilityLevel', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
    h("div", null, [
      h(Text, {type: "supporting", display: "block"}, {default: () => "Normal heading: visual and semantic levels match"}),
      h(Heading, {level: 2}, {default: () => "Section Title (h2, aria-level=2)"}),
    ]),
    h("div", {style: {marginTop: '16px'}}, [
      h(Text, {type: "supporting", display: "block"}, {default: () => "Sidebar heading: visual h2 but semantic h3 (doesn't affect main outline)"}),
      h(Heading, {level: 2, accessibilityLevel: 3}, {default: () => "Sidebar Section (looks like h2, aria-level=3)"}),
    ]),
  ])),
  sample('Strikethrough', 'Deprecated Section', {level: 2, hasStrikethrough: true}),
  composition('Capsize', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "Without capsize (red border shows extra space):"}),
      h("div", {style: {border: '1px solid red', display: 'inline-block'}}, [
        h(Heading, {level: 1}, {default: () => "Regular Heading"}),
      ]),
    ]),
    h("div", null, [
      h(Text, {type: "label", display: "block"}, {default: () => "With capsize (optically aligned):"}),
      h("div", {style: {border: '1px solid red', display: 'inline-block'}}, [
        h(Heading, {level: 1, hasCapsize: true}, {default: () => "Capsize Heading"}),
      ]),
    ]),
  ])),
  composition('PageLayout', () => h("div", {style: {maxWidth: '800px'}}, [
    h(Heading, {level: 1}, {default: () => "Dashboard Overview"}),
    h(Text, {type: "supporting", display: "block"}, {default: () => "Last updated 5 minutes ago"}),
    h("div", {style: {marginTop: '32px'}}, [
      h(Heading, {level: 2}, {default: () => "Recent Activity"}),
      h(Text, {type: "body", display: "block"}, {default: () => "Here's what's been happening in your workspace."}),
    ]),
    h("div", {style: {marginTop: '24px'}}, [
      h(Heading, {level: 3}, {default: () => "Today"}),
      h(Text, {type: "body", display: "block"}, {default: () => [
        "• Project Alpha updated",
        h("br"),
        "• 3 new comments",
        h("br"),
        "• Task completed",
      ]}),
    ]),
  ])),
  composition('CardGrid', () => h("div", {style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px', maxWidth: '800px', }}, [
    [1, 2, 3].map(i => (
        h("div", {key: i, style: { padding: '16px', borderRadius: '8px', border: '1px solid #e0e0e0', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', }}, [
      h(Heading, {level: 3, maxLines: 1}, {default: () => [
        i === 1 && 'Very Long Card Title That Gets Truncated',
        i === 2 && 'Another Card',
        i === 3 && 'Third Card With An Even Longer Title That Will Be Truncated',
      ]}),
      h(Text, {type: "body", maxLines: 2, display: "block"}, {default: () => "This is a card description that might be quite long and needs to be truncated after two lines to keep the card compact and uniform."}),
      h(Text, {type: "supporting", display: "block"}, {default: () => [
        "Updated ",
        i,
        " hour",
        i > 1 ? 's' : '',
        " ago",
      ]}),
    ])
      )),
  ])),
  composition('AuditMatrix', () => h("div", {style: {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)', boxSizing: 'border-box', inlineSize: '100%', maxInlineSize: '360px', minInlineSize: 0}}, [
    h(Heading, {"data-audit-case": "level-2", level: 2}, {default: () => "Level two section"}),
    h(Heading, {"data-audit-case": "outline-equal", level: 3, accessibilityLevel: 3}, {default: () => "Matching outline level"}),
    h(Heading, {"data-audit-case": "outline-override", level: 2, accessibilityLevel: 4}, {default: () => "Drawn as two, outlined as four"}),
    h(Heading, {"data-audit-case": "display-1", level: 2, type: "display-1"}, {default: () => "Display one"}),
    h(Heading, {"data-audit-case": "display-2", level: 2, type: "display-2"}, {default: () => "Display two"}),
    h(Heading, {"data-audit-case": "display-3", level: 2, type: "display-3"}, {default: () => "Display three"}),
    h(Heading, {"data-audit-case": "display-weight", level: 2, type: "display-2", weight: "bold"}, {default: () => "Display two, bold"}),
    h(Heading, {"data-audit-case": "secondary", level: 3, color: "secondary"}, {default: () => "Secondary heading"}),
    h(Heading, {"data-audit-case": "justify-center", level: 4, justify: "center"}, {default: () => "Centered heading"}),
    h(Heading, {"data-audit-case": "justify-end", level: 4, justify: "end"}, {default: () => "End-aligned heading"}),
    h(Heading, {"data-audit-case": "truncate-1", level: 3, maxLines: 1}, {default: () => "A single-line heading that is far too long for this column"}),
    h(Heading, {"data-audit-case": "truncate-2", level: 3, maxLines: 2, hasTruncateTooltip: "below"}, {default: () => "A two-line heading that keeps going well past its second line so the clamp has something to cut"}),
    h(Heading, {"data-audit-case": "long-token", level: 3}, {default: () => "Report_2026_quarterly_revenue_by_region_and_product_line_final"}),
  ])),
];

export default stories;
