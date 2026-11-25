// Copyright (c) Meta Platforms, Inc. and affiliates.

import {registerEnglishFallback, useComponentTranslator, type TranslatorFn} from '../../i18n';
import chatComposerEnglish from '../../i18n/generated-english/Chat/ChatComposer.generated';
import chatComposerDrawerEnglish from '../../i18n/generated-english/Chat/ChatComposerDrawer.generated';
import chatComposerInputEnglish from '../../i18n/generated-english/Chat/ChatComposerInput.generated';
import chatDictationButtonEnglish from '../../i18n/generated-english/Chat/ChatDictationButton.generated';
import chatLayoutEnglish from '../../i18n/generated-english/Chat/ChatLayout.generated';
import chatLayoutScrollButtonEnglish from '../../i18n/generated-english/Chat/ChatLayoutScrollButton.generated';
import chatMessageEnglish from '../../i18n/generated-english/Chat/ChatMessage.generated';
import chatMessageListEnglish from '../../i18n/generated-english/Chat/ChatMessageList.generated';
import chatMessageMetadataEnglish from '../../i18n/generated-english/Chat/ChatMessageMetadata.generated';
import chatPastedTextTokenEnglish from '../../i18n/generated-english/Chat/ChatPastedTextToken.generated';
import chatSendButtonEnglish from '../../i18n/generated-english/Chat/ChatSendButton.generated';
import chatToolCallsEnglish from '../../i18n/generated-english/Chat/ChatToolCalls.generated';
import pastedTextLabelEnglish from '../../i18n/generated-english/Chat/pastedTextLabel.generated';
import useSpeechRecognitionEnglish from '../../i18n/generated-english/Chat/useSpeechRecognition.generated';
import useTriggerMenuEnglish from '../../i18n/generated-english/Chat/useTriggerMenu.generated';

registerEnglishFallback(chatComposerEnglish);
registerEnglishFallback(chatComposerDrawerEnglish);
registerEnglishFallback(chatComposerInputEnglish);
registerEnglishFallback(chatDictationButtonEnglish);
registerEnglishFallback(chatLayoutEnglish);
registerEnglishFallback(chatLayoutScrollButtonEnglish);
registerEnglishFallback(chatMessageEnglish);
registerEnglishFallback(chatMessageListEnglish);
registerEnglishFallback(chatMessageMetadataEnglish);
registerEnglishFallback(chatPastedTextTokenEnglish);
registerEnglishFallback(chatSendButtonEnglish);
registerEnglishFallback(chatToolCallsEnglish);
registerEnglishFallback(pastedTextLabelEnglish);
registerEnglishFallback(useSpeechRecognitionEnglish);
registerEnglishFallback(useTriggerMenuEnglish);


export const useChatTranslate = useComponentTranslator;

export function formatPastedTextLabel(text: string, translate: TranslatorFn): string {
  return translate('@astryx.chat.pastedText.label', {
    lines: text.split('\n').length,
    chars: text.length,
  });
}
