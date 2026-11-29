/**
 * 行内 markdown 子集的解析半 —— 逐字移植上游 apps/docsite/src/components/docs/inlineTokens.ts。
 *
 * 刻意不做完整 markdown parser：超过「label 整体是一个代码 span」的嵌套保持字面量，
 * 与文档作者实际写法一致。
 */

/** One piece of an authored inline string. */
export type InlineToken =
  | {type: 'text'; value: string}
  | {type: 'code'; value: string}
  | {
      type: 'link';
      href: string;
      /** Label text, with the backticks stripped when `isCodeLabel` is true. */
      label: string;
      /** True when the entire label was a single code span. */
      isCodeLabel: boolean;
    };

const TOKEN = /`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g;

/** A link label that is entirely one code span, e.g. [`<Theme>`](/x). */
const CODE_LABEL = /^`([^`]+)`$/;

/** Split an authored inline string into text, code, and link tokens. */
export function tokenizeInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(TOKEN)) {
    if (match.index > lastIndex) {
      tokens.push({type: 'text', value: text.slice(lastIndex, match.index)});
    }

    const [whole, code, linkLabel, linkHref] = match;
    if (code != null) {
      tokens.push({type: 'code', value: code});
    } else if (linkLabel != null && linkHref != null) {
      const codeLabel = CODE_LABEL.exec(linkLabel);
      tokens.push({
        type: 'link',
        href: linkHref,
        label: codeLabel != null ? codeLabel[1] : linkLabel,
        isCodeLabel: codeLabel != null,
      });
    }

    lastIndex = match.index + whole.length;
  }

  if (lastIndex < text.length) {
    tokens.push({type: 'text', value: text.slice(lastIndex)});
  }

  return tokens;
}
