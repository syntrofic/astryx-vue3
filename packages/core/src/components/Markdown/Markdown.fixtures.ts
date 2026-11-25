// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Markdown.fixtures.ts
 * @output parity:dom 输入（官方 React Markdown vs Vue Markdown，同一份 props/slots）
 * @position 覆盖块级/行内语法、density、contentWidth/contentAlign、display=inline、
 *   citation、安全 URL 拒绝、表格对齐等关键分支。
 *
 * 说明：官方 `children: string` 在 fixtures 里用 `slots.default`（文本）表达，
 * parity harness 会同时把它作为 React 的 children 与 Vue 的默认插槽传入。
 */

export const fixtures = [
  {name: 'heading', slots: {default: '# Hello'}},
  {
    name: 'headings-all',
    slots: {default: '# H1\n\n## H2\n\n### H3\n\n#### H4\n\n##### H5\n\n###### H6'},
  },
  {
    name: 'heading-level-start-3',
    props: {headingLevelStart: 3},
    slots: {default: '## Two\n\n### Three'},
  },
  {
    name: 'paragraph-inline',
    slots: {
      default:
        'Plain **bold**, *italic*, ~~strike~~, `code`, and [link](https://example.com).',
    },
  },
  {name: 'paragraph-softbreak', slots: {default: 'line one\nline two'}},
  {name: 'paragraph-hardbreak', slots: {default: 'line one  \nline two'}},
  {
    name: 'link-external',
    slots: {default: 'See [site](https://example.com) for more.'},
  },
  {name: 'link-internal', slots: {default: '[docs](/guide)'}},
  {name: 'link-unsafe', slots: {default: '[x](javascript:alert(1))'}},
  {name: 'image', slots: {default: '![alt](/a.png)'}},
  {name: 'image-empty', slots: {default: '![alt]()'}},
  {name: 'list-unordered', slots: {default: '- one\n- two'}},
  {name: 'list-ordered', slots: {default: '1. one\n2. two'}},
  {name: 'list-ordered-start', slots: {default: '3. three\n4. four'}},
  {name: 'list-nested', slots: {default: '- a\n  - b\n  - c\n- d'}},
  {name: 'task-list', slots: {default: '- [x] done\n- [ ] todo'}},
  {name: 'code-fenced-language', slots: {default: '```text\nconst x = 1;\n```'}},
  {name: 'code-fenced-no-lang', slots: {default: '```\nplain\n```'}},
  // 围栏语言解析（官方 parseFenceLanguage + parser legacy language 投影）：
  // `diff` 是 plaintext 上的 diff 层；`diff-<lang>` 是 `<lang>` 上的 diff 层；
  // `diff-` 的官方语义是「普通语言 diff-（legacy 词 diff）」，不是 diff 层；
  // `ts.foo` 的 legacy 语言是首个 \w* 词（ts）。
  {
    name: 'code-fenced-diff',
    slots: {
      default:
        '```diff\n@@ -1,2 +1,2 @@\n const a = 1;\n-const b = 2;\n+const b = 3;\n```',
    },
  },
  {
    name: 'code-fenced-diff-language',
    slots: {
      default:
        '```diff-ts\n@@ -1 +1 @@\n-const a: number = 1;\n+const a: number = 2;\n```',
    },
  },
  {name: 'code-fenced-diff-empty-suffix', slots: {default: '```diff-\n+added\n```'}},
  {name: 'code-fenced-punctuated-language', slots: {default: '```ts.foo\nconst a = 1;\n```'}},
  {name: 'blockquote', slots: {default: '> quoted **text**\n> more'}},
  {name: 'hr', slots: {default: 'a\n\n---\n\nb'}},
  {name: 'table', slots: {default: '| A | B |\n| --- | ---: |\n| 1 | 2 |'}},
  {
    name: 'table-alignment',
    slots: {default: '| Left | Center | Right |\n| :--- | :---: | ---: |\n| a | b | c |'},
  },
  {
    name: 'density-compact',
    props: {density: 'compact'},
    slots: {default: '# Hi\n\npara\n\n- one'},
  },
  {
    name: 'content-width-500',
    props: {contentWidth: 500},
    slots: {default: '# Hi\n\npara\n\n- one\n\n```js\nx\n```'},
  },
  {
    name: 'content-align-center',
    props: {contentWidth: 500, contentAlign: 'center'},
    slots: {default: 'para\n\n| A |\n| --- |\n| 1 |'},
  },
  {
    name: 'inline-display',
    props: {display: 'inline'},
    slots: {default: '**bold** and `code` and [l](https://e.com)'},
  },
  {
    name: 'citation-label',
    props: {sources: {doc1: {title: 'Doc One'}}},
    slots: {default: 'See [doc1] and [doc2].'},
  },
  {
    name: 'citation-number',
    props: {
      sources: {doc1: {title: 'Doc One'}, doc2: {title: 'Doc Two'}},
      citationStyle: 'number',
    },
    slots: {default: 'A [doc1] and B [doc2].'},
  },
  {name: 'heading-inline-code', slots: {default: '## `code` heading'}},
  {
    name: 'mixed',
    slots: {
      default:
        '## Getting Started\n\nInstall:\n\n```text\nnpm install x\n```\n\nThen use:\n\n```text\nimport {Button} from "x";\n```\n\n**Bold**, *italic*, and `inline code` all work.',
    },
  },
] as const;
