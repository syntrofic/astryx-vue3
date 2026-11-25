// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/ChatDictationButton in Astryx Storybook v0.7.17 (MIT).
import {h, ref} from 'vue';
import {ChatComposer, ChatComposerInput, ChatDictationButton, useChatDictation,
  type ChatComposerInputHandle, type UseSpeechRecognitionReturn,
} from '@syntrofic/core';
import {chatInputStory} from './chatInputStoryHelpers';
import type {Fixture} from './storyCatalog';

const idleDictation: UseSpeechRecognitionReturn = {
  volume: 0,
  rawBands: [0, 0, 0, 0, 0],
  bands: [0, 0, 0, 0, 0],
  isSupported: true,
  isListening: false,
  isSpeaking: false,
  interimTranscript: '',
  start: () => {},
  stop: () => {},
  abort: () => {},
  toggle: () => {},
};

const listeningDictation: UseSpeechRecognitionReturn = {
  volume: 0.05,
  rawBands: [0.08, 0.06, 0.04, 0.02, 0.01],
  bands: [0.08, 0.06, 0.04, 0.02, 0.01],
  isSupported: true,
  isListening: true,
  isSpeaking: false,
  interimTranscript: '',
  start: () => {},
  stop: () => {},
  abort: () => {},
  toggle: () => {},
};

const speakingDictation: UseSpeechRecognitionReturn = {
  volume: 0.12,
  rawBands: [0.15, 0.12, 0.08, 0.05, 0.02],
  bands: [0.15, 0.12, 0.08, 0.05, 0.02],
  isSupported: true,
  isListening: true,
  isSpeaking: true,
  interimTranscript: 'hello world',
  start: () => {},
  stop: () => {},
  abort: () => {},
  toggle: () => {},
};

const clippingDictation: UseSpeechRecognitionReturn = {
  ...speakingDictation,
  volume: 0.3,
  bands: [0.2, 0.2, 0.2, 0.2, 0.2],
};

const unsupportedDictation: UseSpeechRecognitionReturn = {
  volume: 0,
  rawBands: [0, 0, 0, 0, 0],
  bands: [0, 0, 0, 0, 0],
  isSupported: false,
  isListening: false,
  isSpeaking: false,
  interimTranscript: '',
  start: () => {},
  stop: () => {},
  abort: () => {},
  toggle: () => {},
};

const submitted = (value: string) => console.log('Submit:', value);
const button = (dictation: UseSpeechRecognitionReturn, isHiddenWhenUnsupported?: boolean) =>
  h(ChatDictationButton, {dictation, isHiddenWhenUnsupported});
const debugLabels = ['170-340', '340-860', '860-1.7k', '1.7-3k', '3k+'];

function volumeDebug(dictation: UseSpeechRecognitionReturn) {
  return h('div', {style: {marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px'}}, [
    h('span', {style: {fontSize: '12px', opacity: 0.5}}, 'Volume:'),
    h('div', {style: {width: '120px', height: '8px', backgroundColor: '#eee', borderRadius: '4px', overflow: 'hidden'}}, [
      h('div', {style: {
        width: `${Math.min(dictation.volume * 200, 100)}%`, height: '100%',
        backgroundColor: dictation.volume > 0.3 ? '#ef4444' : '#22c55e', borderRadius: '4px', transition: 'width 0.08s ease-out',
      }}),
    ]),
    h('span', {style: {fontSize: '12px', fontFamily: 'monospace', opacity: 0.5}}, dictation.volume.toFixed(2)),
  ]);
}
function bandDebug(dictation: UseSpeechRecognitionReturn) {
  const barHeight = 40;
  function bar(level: number, backgroundColor: string) {
    return h('div', {style: {
      width: '8px', backgroundColor, height: `${Math.min(level * barHeight * 5, barHeight)}px`, borderRadius: '2px',
    }});
  }
  return h('div', {style: {marginTop: '12px'}}, [
    h('div', {style: {fontSize: '12px', fontWeight: 600, marginBottom: '4px'}}, 'Band Debug (raw vs calibrated)'),
    h('div', {style: {display: 'flex', gap: '8px', fontFamily: 'monospace', fontSize: '11px'}},
      debugLabels.map((label, i) => {
        const raw = dictation.rawBands[i] ?? 0;
        const clean = dictation.bands[i] ?? 0;
        return h('div', {key: label, style: {display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', flex: 1}}, [
          h('div', {style: {display: 'flex', gap: '2px', alignItems: 'flex-end', height: '40px'}}, [
            bar(raw, 'rgba(200,200,200,0.5)'), bar(clean, '#3b82f6'),
          ]),
          h('span', {style: {opacity: 0.5, fontSize: '9px'}}, label),
          h('span', {style: {opacity: 0.4}}, `r:${raw.toFixed(3)}`),
          h('span', {style: {color: '#3b82f6'}}, `c:${clean.toFixed(3)}`),
        ]);
      }),
    ),
    h('div', {style: {fontSize: '10px', opacity: 0.4, marginTop: '4px'}}, 'Gray = raw mic, Blue = after noise floor'),
  ]);
}

const stories: readonly Fixture[] = [
  chatInputStory('Idle', () => () => button(idleDictation)),
  chatInputStory('Listening', () => () => button(listeningDictation)),
  chatInputStory('Speaking', () => () => button(speakingDictation)),
  chatInputStory('Clipping', () => () => button(clippingDictation)),
  chatInputStory('Unsupported', () => () => h('div', [
    h('p', {style: {marginBottom: '8px'}}, 'Button is hidden when unsupported (nothing below):'),
    button(unsupportedDictation),
  ])),
  chatInputStory('UnsupportedVisible', () => () => button(unsupportedDictation, false)),
  chatInputStory('InSendActions', () => () => h(ChatComposer, {onSubmit: submitted}, {
    'send-actions': () => button(idleDictation),
  })),
  chatInputStory('AsSendButton', () => () => h(ChatComposer, {onSubmit: submitted}, {
    'send-button': () => button(listeningDictation),
  })),
  chatInputStory('Interactive', () => {
    const inputRef = ref<ChatComposerInputHandle | null>(null);
    const dictation = useChatDictation({inputRef, hasSounds: true, onResult: text => console.log('Final:', text)});
    return () => h('div', [
      h(ChatComposer, {onSubmit: submitted}, {
        input: () => h(ChatComposerInput, {ref: inputRef}),
        'send-actions': () => button(dictation),
      }),
      dictation.isListening ? volumeDebug(dictation) : null,
      dictation.isListening ? bandDebug(dictation) : null,
      dictation.isSupported ? null : h('p', {style: {marginTop: '8px', color: 'red'}}, 'SpeechRecognition is not supported in this browser.'),
    ]);
  }),
];
export default stories;
