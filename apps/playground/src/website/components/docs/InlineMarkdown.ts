/**
 * 行内 markdown 渲染 —— 移植上游 apps/docsite/src/components/docs/inlineMarkdown.tsx。
 * 输出文本、InlineCode chip 与带 prose-link 处理的链接；外部链接新标签页打开。
 * 站内上游路径（/docs/x、/components/Y）经 toSiteHref 改写成 hash 路由。
 */
import {defineComponent, h, Fragment, type VNodeChild} from 'vue';
import {Code} from '@syntrofic/core/CodeBlock';
import InlineCode from './InlineCode.vue';
import {tokenizeInline, type InlineToken} from './inlineTokens';
import {toSiteHref} from './linkify';
import {withPortNames, withPortStems} from './portStem';

function renderLink(token: Extract<InlineToken, {type: 'link'}>): VNodeChild {
  const isExternal = /^https?:\/\//.test(token.href);
  const href = isExternal ? token.href : toSiteHref(token.href);
  return h(
    'a',
    {
      href,
      rel: isExternal ? 'noreferrer' : undefined,
      target: isExternal ? '_blank' : undefined,
      class: [
        'docs-prose-link',
        token.isCodeLabel ? 'docs-prose-link--chip' : '',
      ],
    },
    // color="inherit" 让 code span 继承链接的 accent 色；
    // Code 默认 primary 会在 anchor 里读成正文色（上游注释同义）。
    token.isCodeLabel
      ? [h(Code, {color: 'inherit'}, () => withPortStems(token.label))]
      : token.label,
  );
}

/** Render a small inline markdown subset: code spans, links, code-span link labels. */
export function renderInlineMarkdown(text: string): VNodeChild {
  return tokenizeInline(text).map((token, i) =>
    h(Fragment, {key: i}, [
      token.type === 'code'
        ? h(InlineCode, {children: token.value})
        : token.type === 'link'
          ? renderLink(token)
          : withPortNames(token.value),
    ]),
  );
}

/** 行内 markdown 的组件形态：`<InlineMarkdown text="…" />`。 */
export const InlineMarkdown = defineComponent(
  (props: {text: string}) => () => renderInlineMarkdown(props.text),
  {props: ['text'], name: 'InlineMarkdown'},
);
