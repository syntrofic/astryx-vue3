// Copyright (c) Meta Platforms, Inc. and affiliates.
// Source content from Astryx Storybook v0.7.17 (MIT).

export const SAMPLE_MD = [
  '# Markdown Demo',
  '',
  'Renders **markdown** with *design-system-consistent* styling.',
  '',
  '## Features',
  '',
  '- Headings mapped to Astryx type scale',
  '- **Bold**, *italic*, and ~~strikethrough~~ text',
  '- [Links](https://example.com) with external detection',
  '- Inline `code` and fenced code blocks',
  '',
  '### Code Block',
  '',
  '```typescript',
  'interface User {',
  '  id: string;',
  '  name: string;',
  '}',
  '',
  'function greet(user: User) {',
  '  return `Hello, ${user.name}!`;',
  '}',
  '```',
  '',
  '### Blockquote',
  '',
  '> Design systems free teams to focus on problems that matter.',
  '',
  '### Table',
  '',
  '| Component | Status | Tests |',
  '|:----------|:------:|------:|',
  '| Markdown | Active | 73 |',
  '| CodeBlock | Active | 44 |',
  '',
  '### Task List',
  '',
  '- [x] Parser',
  '- [x] Renderer',
  '- [ ] Storybook stories',
  '',
  '---',
  '',
  '1. First ordered item',
  '2. Second ordered item',
].join('\n');

export const STREAMING_RESPONSE = [
  '## Setting Up a Design System',
  '',
  "A design system is more than a component library — it's a **shared language** between design and engineering. Here's how to build one that scales.",
  '',
  '### 1. Start with Tokens',
  '',
  'Design tokens are the atomic values that define your visual language:',
  '',
  '```typescript',
  'const tokens = {',
  '  color: {',
  "    primary: '#0066FF',",
  "    secondary: '#6B7280',",
  "    success: '#10B981',",
  "    danger: '#EF4444',",
  '  },',
  '  spacing: {',
  "    xs: '4px',",
  "    sm: '8px',",
  "    md: '16px',",
  "    lg: '24px',",
  "    xl: '32px',",
  '  },',
  '  radius: {',
  "    sm: '4px',",
  "    md: '8px',",
  "    lg: '16px',",
  "    full: '9999px',",
  '  },',
  '};',
  '```',
  '',
  'These tokens should be the *single source of truth* for every component.',
  '',
  '### 2. Component Architecture',
  '',
  'Good components follow these principles:',
  '',
  '- **Composable** — small pieces that combine into complex UIs',
  '- **Accessible** — keyboard navigation and screen reader support built-in',
  '- **Themeable** — visual customization without forking',
  "- **Documented** — usage examples, props tables, and do/don't guidelines",
  '',
  '> The best design systems are *opinionated enough* to ensure consistency, but *flexible enough* to handle edge cases gracefully.',
  '',
  '### 3. Adoption Strategy',
  '',
  'Rolling out a design system requires planning:',
  '',
  '| Phase | Duration | Goal |',
  '|:------|:--------:|:-----|',
  '| Alpha | 4 weeks | Core components, internal dogfooding |',
  '| Beta | 8 weeks | Expanded component set, 2-3 pilot teams |',
  '| GA | Ongoing | Full adoption, migration support |',
  '',
  'Key metrics to track:',
  '',
  '1. **Component coverage** — what percentage of UI patterns are served',
  '2. **Adoption rate** — teams actively using the system',
  '3. **Contribution rate** — external PRs and feature requests',
  '4. **Consistency score** — visual audits across products',
  '',
  '### 4. Maintenance',
  '',
  'A design system is a *living product*. Plan for:',
  '',
  '- [x] Automated visual regression testing',
  '- [x] Semantic versioning with changelogs',
  '- [ ] Breaking change codemods',
  '- [ ] Cross-platform support (web, mobile, native)',
  '',
  '---',
  '',
  "The most important thing? **Ship early, iterate often.** A design system that exists and is used beats a perfect one that's still in planning.",
].join('\n');

export const NESTED_LIST_DEPTHS = Array.from({length: 9}, (_, depth) => depth);

export const MIXED_DIRECTION_MD = [
  '## Release notes',
  '',
  'This paragraph reads from left to right.',
  '',
  'הפסקה הזאת נקראת מימין לשמאל.',
  '',
  '> ציטוט שנקרא מימין לשמאל.',
  '',
  '- An English item',
  '- פריט בעברית',
  '',
  '| Name | שם |',
  '| --- | --- |',
  '| Markdown | מסמך |',
].join('\n');

export const SHORT_SIX_COLUMN_TABLE = [
  '| Step | Time | Code | Tier | Runs | Team |',
  '|---|---|---|---|---|---|',
  '| Init | 12 ms | 200 | A | 3 | Core |',
  '| Sync | 84 ms | 200 | A | 1 | Core |',
  '| Lint | 2.1 s | 422 | B | 2 | Docs |',
  '| Ship | 9.4 s | 200 | A | 1 | Docs |',
].join('\n');

export const WIDE_TOKEN_TABLE = [
  '| Identifier | Endpoint | Status | Accessibility status and remediation owner |',
  '|---|---|---|---|',
  '| [PR #6860](https://github.com/meta/astryx/pull/6860) | https://example.com/v2/pipelines/build/runs/1284/logs | `needs_revision_before_landing_v2` | Pass |',
  '| [PR #6852](https://github.com/meta/astryx/pull/6852) | https://example.com/v2/pipelines/docs/runs/97/logs | `ContentNegotiationMiddleware` | Review |',
].join('\n');

export const SIX_PROSE_COLUMN_TABLE = [
  '| Stage | What it does | When it runs | What it needs | What it emits | Who reads it |',
  '|---|---|---|---|---|---|',
  '| Parse | Turns the source text into blocks and inline nodes | On every edit | The raw document | A canonical tree | The renderer |',
  '| Render | Maps each node in the tree onto a part | After a parse | A canonical tree | Rendered output | The reader |',
].join('\n');

export const EDGE_SHAPE_TABLES = [
  '| Status | Owner |',
  '|---|---|',
  '',
  '| A | B | C |',
  '|---|---|---|',
  '|  | only the middle cell has content |  |',
  '',
  '| Key | Value |',
  '|---|---|',
  `| digest | ${'a1b2c3d4e5'.repeat(18)} |`,
  '',
  '| Ref | Where it points |',
  '|---|---|',
  '| [the parser guide](https://example.com/docs/parser) and `parseDocument` | Both in one cell |',
  '',
  '| Id | Description |',
  '|---|---|',
  '| 7 | A column at the minimum floor next to one that reaches the cap and keeps going well past it |',
].join('\n');

export const API_REFERENCE_TABLE = [
  '| Method | Path | Behavior | Response |',
  '|---|---|---|---|',
  '| `GET` | `/v2/projects/{projectId}/documents` | Lists documents in the project, newest first. Paginates with `cursor`. | `200` `DocumentPage` |',
  '| `POST` | `/v2/projects/{projectId}/documents` | Creates a document. Rejects a duplicate `slug` in the same project. | `201` `Document`, `409` on conflict |',
  '| `PATCH` | `/v2/documents/{documentId}` | Updates title, body, or tags. Fields left out are untouched. | `200` `Document` |',
  '| `DELETE` | `/v2/documents/{documentId}` | Soft-deletes the document; it stays readable for 30 days. | `204` no content |',
].join('\n');

export const RELEASE_STATUS_TABLE = [
  '| Service | Environment | Version | State | Updated | Owner |',
  '|---|---|---|---|---|---|',
  '| `web-gateway` | production | `4.12.0` | Healthy | 2 h ago | Platform |',
  '| `web-gateway` | staging | `4.13.0-rc.2` | Rolling out | 11 min ago | Platform |',
  '| `search-indexer` | production | `2.8.4` | Degraded — reindexing a shard after a failed migration | 40 min ago | Search |',
  '| `notifications` | production | `1.30.1` | Healthy | 6 h ago | Messaging |',
].join('\n');

export const FEATURE_COMPARISON_TABLE = [
  '| Capability | Available on the free plan | Included in the team plan | Notes for administrators |',
  '|---|---|---|---|',
  '| Single sign-on | No | Yes | Requires a verified domain and a SAML or OIDC provider. |',
  '| Audit log retention | 7 days | 400 days | Exportable as newline-delimited JSON from the admin console. |',
  '| Scheduled exports | No | Yes | Runs nightly; a failed run retries twice before it alerts the owner. |',
  '| Seats included | 3 | 25 | Additional seats are billed monthly and prorated. |',
].join('\n');

export const imageSource = `
Here is some text before the image.

![A landscape photo](https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=680&h=400&fit=crop&auto=format)

Text between two images.

![A tall portrait photo](https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=400&h=600&fit=crop&auto=format)

And here's a really wide one:

![Wide panoramic shot](https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=1200&h=300&fit=crop&auto=format)

Final paragraph after all images.
`;

export const CONTENT_ALIGN_TEXT = `
# Content Alignment

This paragraph is constrained by \`contentWidth\`. Notice how it's narrower than the code block and table below. The alignment prop controls where this narrow prose sits within the wider container.

Here's a bullet list that also respects prose width:
- First item with some explanation text
- Second item that wraps to show the width constraint
- Third item for good measure

\`\`\`typescript
// Code blocks break out to full container width regardless of contentAlign
export function calculateLayout(items: Item[], containerWidth: number): Layout {
  const columns = Math.floor(containerWidth / COLUMN_MIN_WIDTH);
  return { columns, gap: GRID_GAP, items: distributeItems(items, columns) };
}
\`\`\`

Back to prose — this paragraph is aligned according to the \`contentAlign\` prop while the code block above spans the full width.

| Component | Status | Notes |
|-----------|--------|-------|
| Button | Stable | Full API |
| CodeBlock | Stable | With collapsible |
| Markdown | In progress | Adding alignment |

Final paragraph after the table.
`;

export const inlinePluginSource = [
      '## Release Notes — v2.1.0',
      '',
      'This release fixes several issues reported in PROJ-42 and introduces',
      'the inline plugins feature requested in #1873.',
      '',
      '### Bug Fixes',
      '',
      '- Fixed crash in streaming mode (BUG-789)',
      '- Resolved memory leak in chat components (PROJ-101)',
      '- **Bold context**: Plugin works inside **PROJ-55 formatting**',
      '',
      '### Code Example (not linkified)',
      '',
      '```typescript',
      '// PROJ-999 and BUG-888 should NOT become links inside code blocks',
      'const ticketId = "PROJ-999";',
      '```',
      '',
      'Inline code is also safe: `PROJ-999` stays as plain text.',
      '',
      '### Migration Guide',
      '',
      'See PROJ-200 for the full pattern. Also check [the docs](/docs/markdown)',
      'for usage alongside regular markdown links.',
    ].join('\n');

export const mathSource = 'A renderer can typeset inline math such as $E = mc^2$ without preprocessing the source.\n\n$$\n\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}\n$$\n\nCode remains opaque: `$not_math$`.';

export const softBreaksSource = [
  'First line',
  'Second **emphasized** line',
  '',
  '[Linked',
  'label](/docs) stays one protected link.',
  '',
  '```text',
  'fenced',
  'code',
  '```',
].join('\n');

export const syntaxPluginSource = '# Plugin composition\n\nHello @{Ada}. Ordinary **Markdown** keeps its behavior, while TODO becomes a transform-owned node.\n\n:::note\nThis callout and mention are typed extension nodes.\n:::\n\nProtected contexts stay literal: `TODO @{Linus}` and [TODO @{Grace}](/people).';

export const delaySource = 'Before the async node.\n\nHello @{Ada}. This sibling Markdown renders immediately.\n\nAfter the async node.';

export const semanticFenceSource = '# Build flow\n\n```diagram Checkout to deploy\nCheckout --> Test --> Deploy\n```\n\nThe plugin renderer presents typed data only for declared languages. Other fences keep the ordinary copyable code fallback:\n\n```text\npnpm test\n```';

export const semanticWithCodeSource = '# Build flow\n\nThe fence plugin claims `diagram` fences, so they render through the plugin even though the host supplies its own code renderer:\n\n```diagram Checkout to deploy\nCheckout --> Test --> Deploy\n```\n\nEvery fence no plugin claims renders through the host code renderer:\n\n```ts\nconst stage = "deploy";\n```';

export const decorationSource =
  '# Release notes\n\nThe parser now streams incrementally.\n\nEverything else is unchanged.';

export const nativeAndRemarkSource = [
  '# Plugin composition',
  '',
  'Hello @{Ada}. TODO becomes a transform-owned node, and SPEC-4821 is claimed',
  'by whichever plugin runs first, next to an [Authored link](/people).',
  '',
  ':::note',
  'Native syntax and an adapted Remark transform share one ordered list.',
  ':::',
  '',
  'Protected contexts stay literal: `TODO @{Linus} SPEC-9999`.',
  '',
  '```txt',
  'SPEC-9999 stays copyable',
  '```',
].join('\n');

export const fullStackFrontmatterSource = [
  '---',
  'title: Plugin rollout',
  'status: ready',
  '---',
  '# Plugin rollout',
  '',
  'Hello @{Ada}. TODO tracks SPEC-4821.',
  '',
  '```diagram Release path',
  'Author --> Review --> Publish',
  '```',
].join('\n');

export const remarkOutsideSource = '# Still readable\n\nProse survives with its [authored link](/people).';

export const simpleMarkdownStories = [
  {name: "Default", args: {
    children: SAMPLE_MD,
  }},
  {name: "TaskItemsAmongPlainItems", args: {
    children: [
      '- [ ] Write the release notes',
      '- Review the open questions',
      '- [x] Tag the release',
    ].join('\n'),
  }},
  {name: "Compact", args: {
    children: SAMPLE_MD,
    density: 'compact',
  }},
  {name: "AIResponse", title: 'AI Response', args: {
    children: STREAMING_RESPONSE,
    density: 'compact',
    headingLevelStart: 3,
  }},
  {name: "LazyContinuations", title: 'Lazy continuations', args: {
    children: [
      '## Wrapped container paragraphs',
      '',
      '> A quoted paragraph can wrap onto another source line',
      'without repeating the quote marker.',
      '>',
      '> A later paragraph can wrap too',
      'and remain in the same quote.',
      '',
      '- A list item can wrap the same way',
      'without repeating its indentation.',
      '',
      '- [ ] A task item also keeps',
      'its unindented continuation.',
      '',
      '> 1. > Nested quote text',
      'continues in the deepest open paragraph.',
      '',
      'This paragraph follows all containers.',
    ].join('\n'),
  }},
  {name: "NestedLists", title: 'Nested lists', args: {
    children: [
      '## Bulleted',
      '',
      ...NESTED_LIST_DEPTHS.map(
        depth => `${'  '.repeat(depth)}- Bullet at depth ${depth}`,
      ),
      '',
      '## Numbered',
      '',
      ...NESTED_LIST_DEPTHS.map(
        depth => `${'   '.repeat(depth)}1. Number at depth ${depth}`,
      ),
      '',
      '## Mixed',
      '',
      '- Mixed at depth 0',
      '  1. Mixed at depth 1',
      '     - Mixed at depth 2',
      '       1. Mixed at depth 3',
      '',
      '## Starts',
      '',
      '26. Start 26',
      '',
      'A paragraph ends that list.',
      '',
      '0. Start 0',
    ].join('\n'),
  }},
  {name: "LongNumberMarkers", args: {
    children: [
      '8. Eight',
      '   1. Nested under eight',
      '9. Nine',
      '   1. Nested under nine',
      '10. Ten',
      '    1. Nested under ten',
      '11. Eleven',
      '12. Twelve',
      '',
      '## Roman counters',
      '',
      '1. Outer',
      '   1. Middle',
      ...Array.from(
        {length: 8},
        (_, index) => `      ${index + 1}. Roman item ${index + 1}`,
      ),
    ].join('\n'),
  }},
  {name: "ShiftedHeadings", title: 'Shifted Headings (start at h3)', args: {
    children: SAMPLE_MD,
    headingLevelStart: 3,
  }},
  {name: "MixedDirection", title: 'Mixed-direction blocks', args: {
    children: MIXED_DIRECTION_MD,
  }},
  {name: "TableFocused", title: 'Table', args: {
    children: [
      '## Comparison Table',
      '',
      '| Feature | React | Vue | Svelte |',
      '|:--------|:-----:|:---:|-------:|',
      '| Virtual DOM | Yes | Yes | No |',
      '| Bundle Size | ~40KB | ~30KB | ~2KB |',
      '| TypeScript | Native | Plugin | Native |',
      '| Learning Curve | Medium | Easy | Easy |',
    ].join('\n'),
  }},
] as const;
