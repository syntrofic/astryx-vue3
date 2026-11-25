// Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
export const CHAT_LAYOUT_CASES = [
  'long',
  'composer',
  'streaming',
  'docked',
] as const;

export type ChatLayoutCase = (typeof CHAT_LAYOUT_CASES)[number];

export interface ChatLayoutCaseInfo {
  /** What the case shows. The transcript opens with it. */
  label: string;
  /**
   * What scrolls the transcript. `document`: the page itself scrolls, and the
   * dock is fixed to the bottom of the viewport. `panel`: ChatLayout scrolls
   * itself inside a fixed-height panel, and the dock sticks to its bottom.
   */
  scroll: 'document' | 'panel';
}

export const CHAT_LAYOUT_CASE_INFO: Record<ChatLayoutCase, ChatLayoutCaseInfo> =
  {
    long: {label: 'A long conversation', scroll: 'document'},
    composer: {
      label: 'The composer and its actions, for the software keyboard',
      scroll: 'document',
    },
    streaming: {
      label: 'A reply streams in, and the conversation follows it',
      scroll: 'document',
    },
    docked: {
      label: 'The composer docked at the bottom of a fixed-height panel',
      scroll: 'panel',
    },
  };

/** The case a `?case=` value names. An unknown or missing value is `long`. */
export function parseChatLayoutCase(value: string | null): ChatLayoutCase {
  return CHAT_LAYOUT_CASES.find(chatCase => chatCase === value) ?? 'long';
}

export interface Message {
  id: number;
  sender: 'user' | 'assistant';
  text: string;
}

const CONVERSATION: Array<Omit<Message, 'id'>> = [
  {
    sender: 'user',
    text: 'Can you help me plan a weekend trip to the coast?',
  },
  {
    sender: 'assistant',
    text: 'Sure. A two-day trip works well: arrive on Saturday morning, walk the cliffs in the afternoon, and keep Sunday for the harbor and the market.',
  },
  {sender: 'user', text: 'What should I pack for changeable weather?'},
  {
    sender: 'assistant',
    text: 'Pack layers: a light rain jacket, a warm sweater and shoes with good grip. The wind on the cliffs is often stronger than in town.',
  },
  {sender: 'user', text: 'Is there a good place to watch the sunset?'},
  {
    sender: 'assistant',
    text: 'The headland past the lighthouse faces west. Get there about 30 minutes early, because the path is narrow and the light changes fast.',
  },
  {sender: 'user', text: 'And somewhere to eat after that?'},
  {
    sender: 'assistant',
    text: 'The harbor has a few small seafood places. Most close their kitchens at 9, so book a table for the evening if you can.',
  },
  {sender: 'user', text: 'How early does the market open on Sunday?'},
  {
    sender: 'assistant',
    text: 'It opens at 8. The bakery stalls sell out first, so go early and leave the harbor walk for later in the morning.',
  },
  {sender: 'user', text: 'Can I get there by train?'},
  {
    sender: 'assistant',
    text: 'Yes. The coast line runs every hour, and the station is a ten minute walk from the harbor. Trains on Sunday evening fill up, so take an earlier one home.',
  },
];

export const REPLY =
  'Here is a plan for Saturday. Take the 8:40 train and leave your bag at the station. Walk the cliff path north to the lighthouse, which takes about two hours with stops. Have lunch at the harbor, then rest before the sunset walk. Book dinner for 8:30 so the kitchen is still open when you get back.';

/** Characters a streamed reply grows by on each step, and the step, in ms. */
export const STREAM_STEP = 6;
export const STREAM_INTERVAL_MS = 50;

/** The reply the streaming case opens on, which streams in. */
export const OPENING_REPLY_ID = 999;

export function seedFor(chatCase: ChatLayoutCase): Message[] {
  // The long case repeats the conversation, so the transcript is several
  // screens tall on a phone.
  const turns = chatCase === 'long' ? 3 : 1;
  const seed: Message[] = Array.from({length: turns}, () => CONVERSATION)
    .flat()
    .map((message, index) => ({...message, id: index + 1}));
  return chatCase === 'streaming'
    ? [...seed, {id: OPENING_REPLY_ID, sender: 'assistant', text: ''}]
    : seed;
}
