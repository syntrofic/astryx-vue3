// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, watchEffect, type PropType} from 'vue';
import {createLinkMatcherWithRegExp, registerAutoLink, type LinkMatcher} from '@lexical/link';
import {$isCodeNode} from '@lexical/code';
import {useRichTextEditor} from './editorContext';
import {EMAIL_MATCHER, URL_MATCHER, sanitizeUrl} from './linkUtils';

export const NEW_TAB_LINK_ATTRIBUTES = {target: '_blank', rel: 'noopener noreferrer'} as const;
const matchUrl = createLinkMatcherWithRegExp(URL_MATCHER, sanitizeUrl);
const matchEmail = createLinkMatcherWithRegExp(EMAIL_MATCHER, email => `mailto:${email}`);

export const DEFAULT_LINK_MATCHERS: LinkMatcher[] = [matchUrl, matchEmail].map(match => text => {
  const link = match(text);
  return link && {...link, attributes: NEW_TAB_LINK_ATTRIBUTES};
});

export interface RichTextEditorAutoLinkPluginProps {
  matchers?: LinkMatcher[];
  onChange?: (url: string | null, prevUrl: string | null) => void;
}

export const RichTextEditorAutoLinkPlugin = defineComponent({
  name: 'RichTextEditorAutoLinkPlugin',
  props: {
    matchers: {type: Array as PropType<LinkMatcher[]>, default: () => DEFAULT_LINK_MATCHERS},
    onChange: Function as PropType<RichTextEditorAutoLinkPluginProps['onChange']>,
  },
  setup(props) {
    const editor = useRichTextEditor();
    watchEffect(cleanup => {
      cleanup(registerAutoLink(editor, {
        matchers: [...props.matchers],
        excludeParents: [$isCodeNode],
        changeHandlers: [(url, previous) => props.onChange?.(url, previous)],
      }));
    });
    return () => null;
  },
});
