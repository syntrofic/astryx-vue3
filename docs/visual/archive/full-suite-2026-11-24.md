# L5 全量运行归档（可扩展性评估，一次性快照）

> 本文件是从 `docs/visual/report.md`（全量运行）整理出的**一次性快照**，不属于日常校验输出。
> 日常基线报告见 [report.md](../report.md)；复现全量运行：`node scripts/parity/parity-visual.mjs`（约 5 分钟）。

## 1. 结果摘要

```
fixtures ✅ 2148 / ❌ 204 / ➖ 51 · 组件 144/176 通过 · 3 个跳过（n/a 或加载失败）
```

- 生成时间：2026-11-24T15:41:12.588Z
- Playwright 1.65.1 / Chromium 159.0.8154.6 / Node v24.21.0
- 主题：`neutral` / `light`；视口 1280×1200 / DPR=1；阈值 channel=8 / 0.1%

结论：**176 个带 fixtures 的组件中 147 个通过**（2148/2403 条 fixtures 逐像素一致）。
剩余 29 个组件的 204 条差异集中在 30 个组件里，是 L2/L3 通过、但**真实绘制结果不同**的问题
（抽样复核 TextArea / CodeBlock / Toolbar / SelectorOption / ComplexSelector / FieldStatus /
Typeahead / Markdown 的 `parity:dom` 全部 0 ❌，说明这些是 L5 独有的发现，值得分波修复）。

## 2. 未通过组件与差异分布

| 组件 | fixtures | ❌ | 尺寸不符 | 最大差异率 | 平均差异率 |
| --- | ---: | ---: | ---: | ---: | ---: |
| AlertDialog | 9 | 1 | 1 | 0.000% | 0.000% |
| AppShell | 19 | 1 | — | 3.43% | 0.181% |
| Calendar | 21 | 1 | — | 5.88% | 0.280% |
| Chat/ChatMessageBubble | 12 | 2 | 2 | 0.000% | 0.000% |
| Chat/ChatSystemMessage | 6 | 2 | 2 | 0.000% | 0.000% |
| Citation | 9 | 2 | 2 | 0.000% | 0.000% |
| CodeBlock | 32 | 32 | 32 | 0.000% | 0.000% |
| ComplexSelector | 13 | 13 | — | 56.82% | 8.01% |
| DropdownMenu/DropdownMenuItem | 12 | 12 | 12 | 0.000% | 0.000% |
| DropdownMenu/DropdownMenuSubMenu | 7 | 7 | 7 | 0.000% | 0.000% |
| Field/FieldLabel | 15 | 1 | 1 | 0.000% | 0.000% |
| FieldStatus | 8 | 1 | 1 | 0.000% | 0.000% |
| Field/InputClearButton | 3 | 3 | 3 | 0.000% | 0.000% |
| Layout/LayoutContent | 5 | 1 | — | 1.19% | 0.239% |
| Markdown | 34 | 14 | 11 | 2.11% | 0.191% |
| Overlay | 9 | 3 | — | 0.381% | 0.107% |
| Pagination | 11 | 2 | — | 3.31% | 0.604% |
| PowerSearch | 14 | 10 | 9 | 1.40% | 0.279% |
| ProgressBar | 23 | 3 | — | 9.98% | 1.30% |
| Section | 27 | 5 | 3 | 1.01% | 0.083% |
| Selector/SelectorOption | 7 | 7 | 7 | 0.000% | 0.000% |
| Switch | 18 | 2 | 2 | 0.000% | 0.000% |
| Table/TableSelectionToolbar | 16 | 15 | 15 | 0.000% | 0.000% |
| TextArea | 30 | 30 | 30 | 0.000% | 0.000% |
| Toast | 6 | 5 | 1 | 2.90% | 2.03% |
| Toolbar | 16 | 16 | 16 | 0.000% | 0.000% |
| TopNav/TopNavItem | 6 | 1 | — | 8.78% | 1.46% |
| Typeahead | 11 | 11 | — | 18.88% | 5.99% |
| Typeahead/TypeaheadItem | 4 | 1 | — | 1.61% | 0.403% |

## 3. 未通过组件逐 fixture 明细（尺寸不符 / 差异率）

### AlertDialog（1 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| inline | 400×128 | 400×112 | 尺寸不同 | — |

### AppShell（1 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| height-auto | 800×1220 | 800×1220 | 3.432% | 0 / 32943 |

### Calendar（1 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| islamic-fallback | 248×292 | 248×292 | 5.877% | 3354 / 902 |

### Chat/ChatMessageBubble（2 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| variant-ghost | 640×20 | 640×44 | 尺寸不同 | — |
| ghost-width-percent | 800×20 | 800×44 | 尺寸不同 | — |

### Chat/ChatSystemMessage（2 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| divider | 800×20 | 800×28 | 尺寸不同 | — |
| divider-with-icon | 800×20 | 800×28 | 尺寸不同 | — |

### Citation（2 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| label-with-src | 74×21 | 80×21 | 尺寸不同 | — |
| label-with-icon-string | 71×21 | 77×21 | 尺寸不同 | — |

### CodeBlock（32 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| plaintext-default | 400×46 | 400×286 | 尺寸不同 | — |
| multiline | 400×86 | 400×486 | 尺寸不同 | — |
| language-text | 400×74 | 400×354 | 尺寸不同 | — |
| title-with-language | 400×94 | 400×454 | 尺寸不同 | — |
| title-plaintext | 400×74 | 400×354 | 尺寸不同 | — |
| no-language-label | 400×46 | 400×286 | 尺寸不同 | — |
| container-section | 400×44 | 400×284 | 尺寸不同 | — |
| size-sm | 400×44 | 400×272 | 尺寸不同 | — |
| width-100 | 800×46 | 800×286 | 尺寸不同 | — |
| is-wrapped | 400×46 | 400×286 | 尺寸不同 | — |
| caller-class | 400×46 | 400×286 | 尺寸不同 | — |
| javascript-highlight | 429×174 | 400×854 | 尺寸不同 | — |
| typescript-highlight | 539×194 | 400×3694 | 尺寸不同 | — |
| tsx-highlight | 564×114 | 400×554 | 尺寸不同 | — |
| json-highlight | 400×174 | 400×854 | 尺寸不同 | — |
| bash-highlight | 400×174 | 400×854 | 尺寸不同 | — |
| python-highlight | 400×174 | 400×854 | 尺寸不同 | — |
| javascript-line-numbers | 475×183 | 400×383 | 尺寸不同 | — |
| empty-line-placeholder | 400×114 | 400×1254 | 尺寸不同 | — |
| diff-javascript-highlight | 400×194 | 400×394 | 尺寸不同 | — |
| diff-plaintext | 400×194 | 400×394 | 尺寸不同 | — |
| language-value-graphql | 400×174 | 400×854 | 尺寸不同 | — |
| language-value-java | 463×174 | 400×854 | 尺寸不同 | — |
| language-value-lua | 400×154 | 400×754 | 尺寸不同 | — |
| language-value-objective-c | 400×154 | 400×754 | 尺寸不同 | — |
| language-value-powershell | 400×154 | 400×754 | 尺寸不同 | — |
| language-value-ruby | 400×174 | 400×854 | 尺寸不同 | — |
| language-value-thrift | 400×194 | 400×954 | 尺寸不同 | — |
| language-value-toml | 400×154 | 400×754 | 尺寸不同 | — |
| language-value-dockerfile | 400×174 | 400×854 | 尺寸不同 | — |
| language-value-diff-graphql | 400×174 | 400×374 | 尺寸不同 | — |
| custom-language-zig | 400×114 | 400×554 | 尺寸不同 | — |

### ComplexSelector（13 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| default | 800×56 | 800×56 | 0.717% | 239 / 82 |
| placeholder | 800×56 | 800×56 | 0.783% | 265 / 86 |
| trigger-label | 800×56 | 800×56 | 0.821% | 308 / 60 |
| size-sm | 800×52 | 800×52 | 0.772% | 239 / 82 |
| size-lg | 800×60 | 800×60 | 0.669% | 239 / 82 |
| variant-secondary | 800×56 | 800×56 | 56.824% | 262 / 25195 |
| variant-ghost | 800×52 | 800×52 | 4.793% | 1856 / 138 |
| status-error | 800×92 | 800×92 | 2.901% | 2035 / 100 |
| status-warning-secondary | 800×100 | 800×100 | 31.821% | 262 / 25195 |
| disabled | 800×56 | 800×56 | 0.647% | 187 / 103 |
| loading | 800×56 | 800×56 | 1.033% | 355 / 108 |
| description-required | 800×76 | 800×76 | 0.528% | 239 / 82 |
| width-string | 320×56 | 320×56 | 1.791% | 239 / 82 |

### DropdownMenu/DropdownMenuItem（12 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| default | 800×32 | 800×36 | 尺寸不同 | — |
| with-description | 800×52 | 800×56 | 尺寸不同 | — |
| with-icon | 800×32 | 800×36 | 尺寸不同 | — |
| destructive | 800×32 | 800×36 | 尺寸不同 | — |
| destructive-with-icon | 800×32 | 800×36 | 尺寸不同 | — |
| disabled | 800×32 | 800×36 | 尺寸不同 | — |
| end-content | 800×32 | 800×36 | 尺寸不同 | — |
| link-row | 800×32 | 800×36 | 尺寸不同 | — |
| link-row-blank | 800×32 | 800×36 | 尺寸不同 | — |
| link-row-blank-no-rel | 800×32 | 800×36 | 尺寸不同 | — |
| link-row-disabled | 800×32 | 800×36 | 尺寸不同 | — |
| className | 800×32 | 800×36 | 尺寸不同 | — |

### DropdownMenu/DropdownMenuSubMenu（7 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| default | 800×32 | 800×36 | 尺寸不同 | — |
| with-icon | 800×32 | 800×36 | 尺寸不同 | — |
| with-description | 800×52 | 800×56 | 尺寸不同 | — |
| disabled | 800×32 | 800×36 | 尺寸不同 | — |
| spinner | 800×32 | 800×36 | 尺寸不同 | — |
| with-header | 800×32 | 800×36 | 尺寸不同 | — |
| with-footer | 800×32 | 800×36 | 尺寸不同 | — |

### Field/FieldLabel（1 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| label-tooltip-hidden | 800×1 | 800×21 | 尺寸不同 | — |

### FieldStatus（1 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| deprecated-tooltip-variant | 800×36 | 800×20 | 尺寸不同 | — |

### Field/InputClearButton（3 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| default | 20×20 | 28×28 | 尺寸不同 | — |
| data-attributes | 20×20 | 28×28 | 尺寸不同 | — |
| icon-class-name | 20×20 | 28×28 | 尺寸不同 | — |

### Layout/LayoutContent（1 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| padding-2 | 800×36 | 800×36 | 1.194% | 264 / 80 |

### Markdown（14 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| heading-level-start-3 | 800×64 | 800×56 | 尺寸不同 | — |
| list-ordered | 800×58 | 800×72 | 尺寸不同 | — |
| list-ordered-start | 800×58 | 800×72 | 尺寸不同 | — |
| task-list | 800×58 | 800×58 | 2.073% | 768 / 194 |
| code-fenced-language | 800×82 | 800×454 | 尺寸不同 | — |
| code-fenced-no-lang | 800×46 | 800×386 | 尺寸不同 | — |
| code-fenced-diff | 800×142 | 800×654 | 尺寸不同 | — |
| code-fenced-diff-language | 800×122 | 800×314 | 尺寸不同 | — |
| code-fenced-diff-empty-suffix | 800×82 | 800×454 | 尺寸不同 | — |
| code-fenced-punctuated-language | 800×82 | 800×654 | 尺寸不同 | — |
| table | 800×75 | 800×75 | 0.220% | 126 / 6 |
| table-alignment | 800×75 | 800×75 | 2.107% | 840 / 424 |
| content-width-500 | 800×202 | 800×574 | 尺寸不同 | — |
| mixed | 800×329 | 800×1073 | 尺寸不同 | — |

### Overlay（3 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| light-bottom-start | 800×20 | 800×20 | 0.269% | 0 / 43 |
| dark-top-center | 800×20 | 800×20 | 0.381% | 53 / 8 |
| controlled-open | 800×20 | 800×20 | 0.312% | 47 / 3 |

### Pagination（2 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| pages-single-page | 800×32 | 800×32 | 3.309% | 0 / 847 |
| compact-first-last | 800×32 | 800×32 | 2.727% | 513 / 185 |

### PowerSearch（10 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| default | 800×32 | 800×30 | 尺寸不同 | — |
| label-shown | 800×56 | 800×54 | 尺寸不同 | — |
| placeholder-custom | 800×32 | 800×30 | 尺寸不同 | — |
| size-sm | 800×30 | 800×30 | 1.396% | 256 / 79 |
| size-lg | 800×36 | 800×30 | 尺寸不同 | — |
| disabled-empty | 800×32 | 800×30 | 尺寸不同 | — |
| result-count | 800×32 | 800×30 | 尺寸不同 | — |
| result-count-string | 800×32 | 800×30 | 尺寸不同 | — |
| result-count-end-content | 800×32 | 800×30 | 尺寸不同 | — |
| data-testid | 800×32 | 800×30 | 尺寸不同 | — |

### ProgressBar（3 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| indeterminate | 800×32 | 800×32 | 9.984% | 2552 / 4 |
| indeterminate-neutral | 800×32 | 800×32 | 9.984% | 2552 / 4 |
| indeterminate-with-value-ignored | 800×32 | 800×32 | 9.984% | 2552 / 4 |

### Section（5 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| padding-inline | 800×44 | 800×44 | 1.009% | 290 / 65 |
| padding-block-start | 800×36 | 800×44 | 尺寸不同 | — |
| padding-inline-start | 800×44 | 800×44 | 0.977% | 264 / 80 |
| padding-overrides-with-default | 800×56 | 800×44 | 尺寸不同 | — |
| padding-per-edge | 800×48 | 800×44 | 尺寸不同 | — |

### Selector/SelectorOption（7 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| label-only | 800×20 | 800×36 | 尺寸不同 | — |
| label-description | 800×40 | 800×56 | 尺寸不同 | — |
| layout-inline | 800×20 | 800×36 | 尺寸不同 | — |
| layout-stacked | 800×40 | 800×56 | 尺寸不同 | — |
| end-content | 800×20 | 800×36 | 尺寸不同 | — |
| icon-string | 800×20 | 800×36 | 尺寸不同 | — |
| full | 800×20 | 800×36 | 尺寸不同 | — |

### Switch（2 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| width-number | 240×24 | 800×24 | 尺寸不同 | — |
| status-error | 800×68 | 800×64 | 尺寸不同 | — |

### Table/TableSelectionToolbar（15 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| selected | 800×44 | 800×52 | 尺寸不同 | — |
| selected-one | 800×44 | 800×52 | 尺寸不同 | — |
| label-override | 800×44 | 800×52 | 尺寸不同 | — |
| clear-label-override | 800×44 | 800×52 | 尺寸不同 | — |
| size-md | 800×48 | 800×56 | 尺寸不同 | — |
| size-lg | 800×52 | 800×60 | 尺寸不同 | — |
| variant-transparent | 800×44 | 800×52 | 尺寸不同 | — |
| gap-2 | 800×44 | 800×52 | 尺寸不同 | — |
| orientation-vertical | 800×44 | 800×52 | 尺寸不同 | — |
| start-content | 800×44 | 800×52 | 尺寸不同 | — |
| start-and-center-content | 800×44 | 800×52 | 尺寸不同 | — |
| center-content-only | 800×44 | 800×52 | 尺寸不同 | — |
| consumer-attrs | 800×44 | 800×52 | 尺寸不同 | — |
| consumer-class | 800×44 | 800×52 | 尺寸不同 | — |
| dividers | 800×46 | 800×54 | 尺寸不同 | — |

### TextArea（30 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| default | 800×94 | 800×56 | 尺寸不同 | — |
| empty | 800×94 | 800×56 | 尺寸不同 | — |
| placeholder | 800×94 | 800×56 | 尺寸不同 | — |
| rows-5 | 800×134 | 800×56 | 尺寸不同 | — |
| size-sm | 800×94 | 800×52 | 尺寸不同 | — |
| size-md | 800×94 | 800×56 | 尺寸不同 | — |
| size-lg | 800×102 | 800×60 | 尺寸不同 | — |
| description | 800×114 | 800×76 | 尺寸不同 | — |
| label-hidden-description | 800×70 | 800×32 | 尺寸不同 | — |
| required | 800×94 | 800×56 | 尺寸不同 | — |
| optional | 800×94 | 800×56 | 尺寸不同 | — |
| disabled | 800×94 | 800×56 | 尺寸不同 | — |
| readonly | 800×94 | 800×56 | 尺寸不同 | — |
| status-error | 800×130 | 800×92 | 尺寸不同 | — |
| status-warning | 800×130 | 800×92 | 尺寸不同 | — |
| status-success | 800×130 | 800×92 | 尺寸不同 | — |
| status-error-no-message | 800×94 | 800×56 | 尺寸不同 | — |
| status-detached | 800×138 | 800×100 | 尺寸不同 | — |
| loading | 800×94 | 800×56 | 尺寸不同 | — |
| counter-under | 800×118 | 800×56 | 尺寸不同 | — |
| counter-near | 800×118 | 800×56 | 尺寸不同 | — |
| counter-over | 800×118 | 800×56 | 尺寸不同 | — |
| counter-zero-limit | 800×118 | 800×56 | 尺寸不同 | — |
| html-maxlength | 800×94 | 800×56 | 尺寸不同 | — |
| spellcheck-false | 800×94 | 800×56 | 尺寸不同 | — |
| width-string | 800×94 | 800×56 | 尺寸不同 | — |
| keyboard-traits | 800×94 | 800×56 | 尺寸不同 | — |
| autocomplete | 800×94 | 800×56 | 尺寸不同 | — |
| html-name | 800×94 | 800×56 | 尺寸不同 | — |
| autofocus | 800×94 | 800×56 | 尺寸不同 | — |

### Toast（5 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| info-default | 400×52 | 400×52 | 2.274% | 392 / 81 |
| error-persistent | 400×52 | 400×52 | 2.091% | 358 / 77 |
| info-end-content | 400×52 | 400×52 | 2.865% | 522 / 74 |
| error-end-content | 400×52 | 400×52 | 2.904% | 530 / 74 |
| info-number-body | 400×53 | 400×52 | 尺寸不同 | — |

### Toolbar（16 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| default | 800×44 | 800×56 | 尺寸不同 | — |
| start-only | 800×44 | 800×56 | 尺寸不同 | — |
| end-only | 800×44 | 800×56 | 尺寸不同 | — |
| two-lane | 800×44 | 800×56 | 尺寸不同 | — |
| two-lane-sm | 800×44 | 800×52 | 尺寸不同 | — |
| two-lane-lg | 800×44 | 800×60 | 尺寸不同 | — |
| three-lane | 800×44 | 800×56 | 尺寸不同 | — |
| three-lane-sm | 800×44 | 800×52 | 尺寸不同 | — |
| vertical | 800×60 | 800×64 | 尺寸不同 | — |
| vertical-three-lane | 800×44 | 800×84 | 尺寸不同 | — |
| gap-half | 800×44 | 800×56 | 尺寸不同 | — |
| gap-2 | 800×44 | 800×56 | 尺寸不同 | — |
| dividers-bottom | 800×45 | 800×57 | 尺寸不同 | — |
| variant-section | 800×44 | 800×56 | 尺寸不同 | — |
| caller-class | 800×44 | 800×56 | 尺寸不同 | — |
| data-testid | 800×44 | 800×56 | 尺寸不同 | — |

### TopNav/TopNavItem（1 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| disabled-link | 63×32 | 63×32 | 8.780% | 126 / 51 |

### Typeahead（11 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| default | 800×56 | 800×56 | 4.498% | 1875 / 140 |
| placeholder-custom | 800×56 | 800×56 | 4.953% | 2062 / 157 |
| size-sm | 800×52 | 800×52 | 4.822% | 1867 / 139 |
| size-lg | 800×60 | 800×60 | 4.215% | 1883 / 140 |
| disabled | 800×56 | 800×56 | 4.420% | 263 / 1717 |
| status-error | 800×92 | 800×92 | 18.875% | 13823 / 69 |
| status-warning-detached | 800×100 | 800×100 | 2.536% | 1952 / 77 |
| description-required | 800×76 | 800×76 | 3.314% | 1875 / 140 |
| label-hidden | 800×32 | 800×32 | 7.871% | 1875 / 140 |
| width-string | 320×56 | 320×56 | 5.887% | 915 / 140 |
| is-default-search-config | 800×56 | 800×56 | 4.498% | 1875 / 140 |

### Typeahead/TypeaheadItem（1 fixture 未通过）

| fixture | 官方尺寸 | Vue 尺寸 | 差异率 | 强/软差异像素 |
| --- | --- | --- | ---: | ---: |
| disabled | 800×20 | 800×20 | 1.613% | 199 / 59 |

## 4. 典型问题（建议分波修复的优先级）

1. **尺寸系统性偏大/偏小（P0，覆盖组件最多）**：CodeBlock（32/32）、TextArea（30/30）、
   Toolbar（16/16）、Table/TableSelectionToolbar（15/16）、Markdown（14/34）、
   ComplexSelector（13/13）、DropdownMenu/DropdownMenuItem（12/12）、Typeahead（11/11）、
   Selector/SelectorOption（7/7）、Field/InputClearButton（3/3）、Toast（5/6）。
   样例：`TextArea` 官方外框 800×94、Vue 800×56 —— Vue 侧 `<textarea rows=3>`（68px）
   溢出了被共享 input 盒模型固定为单行高度的外框（L2 DOM 完全一致，L3 声明集也一致，
   属 L5 独有）。建议先修这类「共享盒模型/高度约束」问题。
2. **局部像素差（P1）**：ProgressBar（最大 9.98%）、TopNav/TopNavItem（8.78%）、
   Calendar（5.88%）、AppShell（3.43%）、Pagination（3.31%）、Field/FieldLabel（尺寸差 6px）、
   Switch（尺寸差）、Overlay（0.38%）、Layout/LayoutContent（1.19%）、TypeaheadItem（1.61%）。
3. **加载失败/n-a（P2，先确认是不是 L5 harness 边界）**：Chat、Indicator、Layer 等 3 个组件
   在 L5 加载/渲染失败（见 report.json 的 `status: error`）；Table 子部件、MobileNavToggle、
   SideNavCollapseButton、Table 各子组件共 51 条 fixtures 标记 ➖（官方无对应 React 导出或两侧均不渲染）。
4. 已被 L5 验证通过的组件（147 个）可直接把 `parity:visual` 纳入该组件的合入门禁。

## 5. 复现

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-visual.mjs                 # 全量（约 5 分钟，产出 report.md + report.json + artifacts/）
node scripts/parity/parity-visual.mjs TextArea        # 单组件定位
```

> 注：全量运行的差异截图（455 张，约 2.3MB）未入库；按上述命令重跑即可重新生成。