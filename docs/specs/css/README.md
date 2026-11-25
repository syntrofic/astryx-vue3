# CSS 声明规格（`docs/specs/css/`）

> 本目录由 `scripts/extract-css-specs.mjs` 从官方 Astryx 源码自动生成，**请勿手改**。
> 事实来源：`.reference/node_modules/@astryxdesign/core/src/**`（`@astryxdesign/core@0.7.17`）。
> 用途：Vue 版组件逐条翻译 StyleX 声明的底稿 + `parity:css`（L3 声明级一致性）的比对基准。

## 1. 命令

```bash
export PATH="$PWD/.tools/node/bin:$PATH"     # DSH 环境必做
node scripts/extract-css-specs.mjs            # 全量生成（124 个目录 + tokens.json + SUMMARY.md）
node scripts/extract-css-specs.mjs --only=Button,Text
node scripts/extract-css-specs.mjs --selfcheck   # 额外生成 SELFCHECK.md（与官方 dist CSS 交叉验证）
```

- 只依赖 Node 内置模块 + 根 `node_modules/typescript`（AST），不新增依赖。
- 幂等：同一份源码重复运行输出逐字节一致（`--selfcheck` 除外，其产物依赖官方 dist CSS 且同样幂等）。
- 退出码：0 成功；1 有目录抽取失败；2 环境/依赖缺失。

## 2. 文件

| 文件 | 内容 |
| --- | --- |
| `<Name>.json` | 每个官方源码目录一份（124 个，含 `hooks`、`utils`、`theme` 等非公开组件目录） |
| `tokens.json` | 令牌定义（`defineVars`）、常量（`defineConsts`）、按组件的令牌引用、未定义变量的分类审计 |
| `SUMMARY.md` | 总量、覆盖率、unparsed 清单、每组件明细、自测交叉验证摘要 |
| `SELFCHECK.md` | 十代表组件核对、全量 `dist/astryx.css` 交叉验证、例外说明 |
| `README.md` | 本文件（schema 契约） |

## 3. `<Name>.json` schema（`format: "syntrofic/css-spec@1"`）

```jsonc
{
  "format": "syntrofic/css-spec@1",
  "component": "AspectRatio",
  "sources": ["src/AspectRatio/AspectRatio.tsx", "src/AspectRatio/index.ts"],
  "source": "src/AspectRatio/AspectRatio.tsx",
  "importedStyleModules": [
    {"module": "src/utils/focusOutline.stylex.ts", "names": ["focusOutlineStyles"], "spec": "utils.json"}
  ],
  "tokens": ["--spacing-2", "--color-accent"],

  // 每个 stylex.create() 调用 = 一个 scope（同一文件可有多个 create）
  "scopes": [
    {
      "id": "AspectRatio#styles",          // <文件stem>#<create 变量名>
      "file": "src/AspectRatio/AspectRatio.tsx",
      "variable": "styles",
      "styles": {                          // 默认上下文的声明（按源码顺序）
        "container": [{"prop": "position", "value": "relative"}]
      },
      "selectors": {                       // 非默认上下文（选择器链路）
        "childFill": [
          {"path": [":not([stylex-hack]) > *"], "suffix": ":not([stylex-hack]) > *",
           "decls": [{"prop": "width", "value": "100%"}]}
        ]
      },
      "media": {                           // 纯 at-rule 链路（@media/@supports/@container/@starting-style）
        "base": [{"path": ["@media (prefers-reduced-motion: reduce)"],
                  "decls": [{"prop": "transition-duration", "value": "0s"}]}]
      },
      "dynamic": {                         // 动态样式函数 stylex.create({key: (a,b) => ({...})})
        "ratio": {
          "params": ["ratio"],
          "decls": [{"prop": "aspect-ratio", "value": "ratio", "dynamic": true}],
          "selectors": [], "media": []
        }
      },
      "styleLocations": {"container": {"file": "src/AspectRatio/AspectRatio.tsx", "line": 96}},
      "keyframes": {                       // 该 scope 引用到的 keyframes（名字已去 hash）
        "spinnerReveal": {"file": "src/Button/Button.tsx", "frames": {"from": [...], "to": [...]}}
      },
      "markers": {"indicatorScope": {"name": "indicatorScope", "module": "src/Indicator/indicator.markers.stylex.ts"}},
      "unparsed": []
    }
  ],

  // 汇总视图：跨 scope 合并；同名 style key 用 `<变量名>.<key>` / `<文件>.<变量名>.<key>` 消歧
  "styles": {"container": [...], "styles.sm": [...]},
  "selectors": {...},
  "media": {...},
  "dynamic": {...},
  "keyframes": {...},
  "markers": {...},
  "keyAliases": {"styles.sm": {"scope": "Avatar#dynamicStyles", "key": "sm"}},

  // parity:css 兼容视图（与 scripts/parity/stylex-spec.mjs 的 live-extract schema 对齐）
  "styleKeys": {
    "container": {
      "file": "src/AspectRatio/AspectRatio.tsx",
      "group": "styles",
      "declarations": {
        "position": "relative",
        "width": ["100%", "auto"],              // 同属性多上下文 → 值数组
        "aspect-ratio": {"unresolved": true, "expression": "ratio"}  // 动态值
      }
    }
  },
  "unparsed": [],
  "stats": {
    "scopes": 2, "styleKeys": 8, "expectedStyleKeys": 8, "dynamicStyleKeys": 1,
    "declarations": 19, "staticDeclarations": 18, "dynamicDeclarations": 1,
    "runtimeExpressionDeclarations": 0, "unparsed": 0, "runtimeExpressionsLogged": 0,
    "keyframes": 0, "tokens": 0, "coveragePercent": 100, "styleKeyCoveragePercent": 100
  }
}
```

### 3.1 选择器路径 `path`

`path` 是从 style key 到声明的**完整上下文链**（保持 StyleX 嵌套语义，可直接翻译为 CSS 嵌套规则）：

- 顶层选择器键（`style object` 的键）：`:hover`、`::before`、`[data-*]`、
  `:not([stylex-hack]) > *`、`&`、`@media …` 等；
- 属性值上下文对象（`prop: {default, ':hover', '@media …'}`）展开为同一 `path` 追加；
- 纯 at-rule 链路进入 `media`（`path` 仍完整）；选择器 + at-rule 混合链路统一放 `selectors`，
  按 `path` 顺序翻译（如 `[":hover", "@media (hover: hover)"]` 表示 `@media (hover: hover)` 内的 `:hover`）。

`stylex.when.*` 选择器写作可读形式：

| 源码 | spec 中的 path |
| --- | --- |
| `stylex.when.ancestor(':hover', indicatorScope)` | `:where-ancestor(:hover, indicatorScope)` |
| `stylex.when.descendant(':is(*)', scope)` | `:where-descendant(:is(*), scope)` |
| `stylex.when.siblingBefore(':focus-visible', marker)` | `:where-sibling-before(:focus-visible, marker)` |

语义（与官方编译产物一致）：`ancestor` = 被 marker 标记的祖先匹配 pseudo 时命中当前元素
（官方编译为 `:where(.xMARKER:pseudo *)`）；`descendant`/`siblingBefore`/`siblingAfter` 依此类推。
Vue 侧必须把 marker 映射为**稳定属性/类**（如 `[data-astryx-scope="indicatorScope"]`），不能依赖官方 hash 类。
marker 的来源文件见 `markers`。

### 3.2 值规则（StyleX → CSS）

| 源码写法 | spec 输出 |
| --- | --- |
| `'100%'`、`'none'`、`'solid'`、`'inherit'` | 原样字符串 |
| 数值 `8`（长度类属性） | `"8px"` |
| 数值 `0` | `"0"`（官方编译产物同样输出 0；parity 归一化视 `0 ≡ 0px`） |
| 无单位属性数值（`zIndex`/`opacity`/`flexGrow`/`flexShrink`/`lineHeight`/`fontWeight`/`order`/`aspectRatio`/`animationIterationCount`/`columns`/`gridRow`/`gridColumn`/…） | 原样数字字符串（白名单见脚本 `UNITLESS_PROPERTIES`） |
| 负数值 `-1` | `"-1px"` / 无单位属性 `"-1"` |
| 令牌 `spacingVars['--spacing-2']`、`colorVars['--color-accent']` | `"var(--spacing-2)"`、`"var(--color-accent)"` |
| 模板字符串混令牌 `` `var(--_button-radius, ${radiusVars['--radius-element']})` `` | `"var(--_button-radius, var(--radius-element))"` |
| 跨模块 `defineConsts` 引用（`dateInputTouchSizes.daySize`） | 编译期内联值（`"44px"`） |
| 同/跨模块纯函数调用（`thumbWidth(16)`） | 编译期内联值（`"var(--_switch-thumb-width, 16px)"`） |
| `stylex.firstThatWorks(a, b)` | `{"prop": …, "value": "a", "fallbacks": ["b"]}`（官方编译为同规则重复声明） |
| `stylex.keyframes({...})` | 记录到 `keyframes`；`animationName` 的值是去 hash 的名字 |
| `stylex.types.number(0)`（令牌默认值） | 内层值（`0`） |
| `stylex.when.*` | `path` 中的 `:where-*` 选择器表达式 |
| `null` / `undefined` | **不产生声明**（StyleX 语义：重置/不输出） |

### 3.3 动态样式（`dynamic`）

`stylex.create({k: (a, b) => ({...})})` 输出到 `dynamic[k] = {params, decls, selectors, media}`：

- 值直接引用参数：`{"prop": "aspect-ratio", "value": "ratio", "dynamic": true}`（与任务示例一致）；
- 含运算/拼接：`{"prop": "font-size", "value": "{{size * 0.4}}px", "dynamic": true}`；
  `{{…}}` 内是需要在 Vue 侧计算的 JS 表达式（静态常量已尽量内联，如 `{{size * 0.45}}`）；
- `numericUnit: "px"`：该属性是长度类属性，StyleX 运行时对**数值**补 px
  （与官方编译出的 `typeof val === "number" ? val + "px" : val` 一致）；字符串值原样使用；
- 动态函数内部的静态声明（如 `maxWidth: 'none'`）按普通声明输出；
- 三元/`typeof` 等只能运行时求值的表达式：保留声明（`value: "{{<原表达式>}}"`, `runtime: true`）
  **同时**登记到 `unparsed`（原因 `dynamic-runtime-expression`），便于人工翻译。

### 3.4 命名与消歧

- `scopes[]` 内始终使用源码 style key 原名；
- 顶层汇总视图（`styles`/`selectors`/`media`/`dynamic`/`styleKeys`）中，若同一目录内多个 scope 出现同名 key，
  按 `<create变量名>.<key>` 消歧；变量名仍冲突时用 `<文件stem>.<create变量名>.<key>`；映射见 `keyAliases`；
- 同文件多个 `stylex.create()` 各自成 scope，id 形如 `Button#sizeStyles`；
- keyframes 重名时以 `<文件stem>.<name>` 命名。

### 3.5 `unparsed`

每条：`{file, scope, styleKey, prop, path, reason, expr}`。`reason` 主要值：

| reason | 含义 |
| --- | --- |
| `dynamic-runtime-expression` | 动态样式里的运行时表达式（已同时保留声明） |
| `computed-key-unresolved` | 计算属性名无法静态求值 |
| `spread-unresolved` | `...spread` 无法解析为对象 |
| `unknown-identifier` / `call-unresolved` / `binary-unresolved` … | 值表达式无法静态求值 |
| `unsupported-property-kind` / `method-in-style-object` … | 非法/不支持的 StyleX 结构 |

> 当前全量运行：**0 条硬失败**，仅 8 条 `dynamic-runtime-expression`（详见 `SUMMARY.md`）。

## 4. `tokens.json` schema（`format: "syntrofic/css-tokens@1"`）

```jsonc
{
  "format": "syntrofic/css-tokens@1",
  "counts": {"definitions": 269, "families": 16, "constants": 25, "references": 2034,
             "distinctReferenced": 611, "unknownTokens": 342,
             "classification": {"private": 243, "declaredInStyles": 32, "definedInTheme": 13, "publicApi": 54}},
  "families": {"colorVars": ["--color-accent", ...], "spacingVars": [...]},
  "definitions": {
    "--spacing-2": {"value": "0.5rem", "family": "spacingVars", "binding": "spacingVars",
                    "file": "src/theme/tokens.stylex.ts"}
  },
  "constants": {                      // defineConsts：编译期内联，不是 CSS 变量
    "dateInputTouchSizes.daySize": {"value": "44px", "binding": "dateInputTouchSizes",
                                    "file": "src/DateInput/tokens.stylex.ts"}
  },
  "unknownTokens": {                  // spec 引用到、但不在 defineVars 定义中的 CSS 变量
    "--_card-radius": {"kind": "private", "private": true, "components": ["Card"], "declaredBy": ["Card"]},
    "--astryx-card-padding": {"kind": "definedInTheme", "private": false, "components": ["Card"], "themes": ["neutral", "butter", ...]},
    "--container-padding-inline-start": {"kind": "declaredInStyles", "private": false,
                                          "components": ["Layout", "Card"], "declaredBy": ["Layout"]},
    "--link-hover-color": {"kind": "publicApi", "private": false, "components": ["Link"]}
  },
  "components": {
    "Button": {"count": 27, "tokens": [...], "knownCount": 27, "privateOrUnknown": []}
  }
}
```

`kind` 分类：

- `private`：`--_*` 组件私有变量（由组件自身写入，非主题契约）；
- `declaredInStyles`：当前 spec 内某组件把它作为声明属性写入（跨组件共享的本地变量，如 `--container-padding-*`）；
- `definedInTheme`：官方主题 CSS（`theme-*/dist/theme.css`）定义的公开组件主题面（如 `--astryx-card-padding`）；
- `publicApi`：官方源码直接引用、但未在上面的定义/声明中出现的公开主题/扩展钩子
  （如 `--astryx-card-padding-block-end`、`--link-hover-color`、`--table-sticky-background`）；
  它们是有意的消费者可覆写变量，文档化于官方组件文档。

## 5. 与官方编译产物的差异（重要）

官方 `dist/astryx.css` 是 **StyleX babel-plugin 编译 + minify 后**的产物，spec 保持**源码级**表达以便逐条溯源：

1. **块轴逻辑属性归一化**：编译器把 `marginBlockStart→marginTop`、`marginBlockEnd→marginBottom`、
   `paddingBlockStart→paddingTop`、`paddingBlockEnd→paddingBottom`、`insetBlockStart→top`、`insetBlockEnd→bottom`、
   `inlineSize/minInlineSize/maxInlineSize→width/minWidth/maxWidth`、`blockSize/minBlockSize/maxBlockSize→height/minHeight/maxHeight`、
   `borderBlockStart/End{Color,Style,Width}→borderTop/Bottom*`、`overflowBlock→overflowY`、`overflowInline→overflowX`
   等。spec 保源码名；Vue 实现两种写法在默认 `horizontal-tb` 下等价，推荐按 spec 写（与契约 §3 的「逐条复制」一致）。
   完整别名单见 `scripts/extract-css-specs.mjs` 的 `OFFICIAL_PROP_ALIASES`（自测交叉验证使用）。
2. **minify 归一化**：逗号后空格、小数前导 0（`.5`）、`0px→0`、`150ms→.15s`、`rgba()` → `rgb(a b c / d)`。
   前四类在 spec 中保持源码写法；交叉验证时做等价归一化。`rgba()` 现代写法无法逐字节匹配（少数）。
   当前全量静态声明 `dist/astryx.css` 命中率 **99.97%**（11160/11163，详见 `SELFCHECK.md`）。
3. **StyleX 原子类 hash 不写入 spec**：Vue 侧目标是稳定选择器（`.astryx-<name>` + `data-*`，见 ADR-1/3）。

## 6. Vue 实现侧使用建议

1. **按 scope 翻译**：每个 `stylex.create()` 对应 SFC `<style>` 中的一组规则；`styles`→默认规则，
   `selectors`/`media` 按 `path` 嵌套展开。
2. **选择器起点**：官方 style key 不等于选择器；Vue 侧用组件契约的稳定类/`data-*`
   （`themeProps('<kebab>', {...})` 产出的 `.astryx-<kebab>[data-*]`），一个 style key 常对应
   某个 `data-*` 分支或内部 `astryx-<name>__part`。
3. **动态值**：一律「内联 CSS 变量 + 类规则」（ADR-4），变量名用可读的 `--astryx-<...>`；
   `numericUnit: "px"` 的动态值在写内联变量时做 `typeof v === 'number' ? v + 'px' : v`。
4. **`null` 不输出声明**；`firstThatWorks` 按 `value` + `fallbacks` 顺序输出多条同属性声明。
5. **keyframes**：`scopes[].keyframes` 给出每帧声明，按去 hash 名字生成同名 `@keyframes`（同一 `@layer` 内）。
6. **`stylex.when.*`**：按 §3.1 语义用稳定 marker 属性重写选择器。
7. `importedStyleModules` 指向的 `utils.json` / `hooks.json` 等是本组件复用的共享样式模块，
   翻译共享样式（如 `interactionOverlay`、`focusOutline`、`layerAnimations`）时从那里取声明。

## 7. 质量指标（当前生成）

| 指标 | 值 |
| --- | ---: |
| 覆盖目录 | 124 |
| `stylex.create` scope | 524 |
| 样式键 | 3219（动态 105） |
| 声明 | 11762（静态 11616 / 动态 138 / 运行时表达式 8） |
| 硬 unparsed | 0（100% 声明级覆盖率） |
| 官方 `dist/astryx.css` 交叉验证 | 99.97%（11160/11163，归一化 + 官方别名后） |
| 十代表组件 style key 独立核对 | 全部一致（`SELFCHECK.md`） |

> 具体数值以每次运行生成的 `SUMMARY.md` 为准（本表为当前快照）。
