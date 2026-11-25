// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {SearchableItem} from '@syntrofic/core/Typeahead';

// Suggestion cards shown once a category is selected.
export const CATEGORY_SUGGESTIONS: Record<
  string,
  Array<{heading: string; body: string; prompt: string}>
> = {
  writing: [
    {
      heading: 'Draft a professional email',
      body: 'Compose a clear, polished email for any audience',
      prompt: 'Help me draft a professional email',
    },
    {
      heading: 'Improve my writing',
      body: 'Enhance the clarity, tone, and flow of my text',
      prompt: 'Review and improve the following text:',
    },
    {
      heading: 'Create a project proposal',
      body: 'Write a proposal with goals, timeline, and deliverables',
      prompt: 'Help me write a project proposal for',
    },
    {
      heading: 'Summarize a document',
      body: 'Condense a long document into key takeaways',
      prompt: 'Summarize the following document into key points:',
    },
  ],
  coding: [
    {
      heading: 'Debug my code',
      body: 'Find and fix issues in a code snippet',
      prompt: 'Help me debug the following code:',
    },
    {
      heading: 'Write a function',
      body: 'Generate a well-typed function with error handling',
      prompt: 'Write a function that',
    },
    {
      heading: 'Explain this code',
      body: 'Break down complex code into understandable pieces',
      prompt: 'Explain what the following code does:',
    },
    {
      heading: 'Review my pull request',
      body: 'Check for bugs, performance, and best practices',
      prompt: 'Review this code for bugs and improvements:',
    },
  ],
  research: [
    {
      heading: 'Compare options',
      body: 'Analyze pros and cons of different approaches',
      prompt: 'Compare the pros and cons of',
    },
    {
      heading: 'Explain a concept',
      body: 'Break down a complex topic in simple terms',
      prompt: 'Explain the concept of',
    },
    {
      heading: 'Find best practices',
      body: 'Research standards and recommended approaches',
      prompt: 'What are the best practices for',
    },
    {
      heading: 'Summarize findings',
      body: 'Compile research into a structured overview',
      prompt: 'Summarize the key findings on',
    },
  ],
  creative: [
    {
      heading: 'Brainstorm ideas',
      body: 'Generate creative concepts for a project',
      prompt: 'Brainstorm ideas for',
    },
    {
      heading: 'Write a story',
      body: 'Create an engaging narrative with characters',
      prompt: 'Write a short story about',
    },
    {
      heading: 'Design a concept',
      body: 'Explore product or visual design ideas',
      prompt: 'Help me design a concept for',
    },
    {
      heading: 'Create a tagline',
      body: 'Craft a memorable phrase for a brand or product',
      prompt: 'Create a catchy tagline for',
    },
  ],
};

// Category filters, shared by the toggle group and the composer mode menu.
export const CATEGORIES = [
  {key: 'writing', label: 'Writing', icon: 'ComposeIcon'},
  {key: 'coding', label: 'Coding', icon: 'CodeIcon'},
  {key: 'research', label: 'Research', icon: 'SearchIcon'},
  {key: 'creative', label: 'Creative', icon: 'LightbulbIcon'},
] as const;

// Composer mode menu: categories plus special modes.
export const MODE_OPTIONS = [
  {key: 'auto', label: 'Auto', icon: 'SparklesIcon'},
  ...CATEGORIES,
  {key: 'sensitive', label: 'Sensitive', icon: 'LockIcon'},
  {key: 'deep', label: 'Deep Mode', icon: 'ClockIcon'},
] as const;

// Modes that insert a composer token instead of switching the active category.
export const TOKEN_MODES: Record<string, string> = {
  sensitive: '/sensitive',
  deep: '/deep-mode',
};

// Composer trigger data: @ mentions and / commands.
export const MENTION_ITEMS: SearchableItem<{role: string}>[] = [
  {id: 'cindy', label: 'Cindy Zhang', auxiliaryData: {role: 'Design Systems'}},
  {id: 'alex', label: 'Alex Johnson', auxiliaryData: {role: 'Frontend'}},
  {id: 'sam', label: 'Sam Rivera', auxiliaryData: {role: 'Backend'}},
  {id: 'jordan', label: 'Jordan Lee', auxiliaryData: {role: 'Product'}},
  {id: 'taylor', label: 'Taylor Kim', auxiliaryData: {role: 'Design'}},
  {id: 'morgan', label: 'Morgan Chen', auxiliaryData: {role: 'Infrastructure'}},
];

export const COMMAND_ITEMS: SearchableItem<{description: string}>[] = [
  {
    id: 'summarize',
    label: 'summarize',
    auxiliaryData: {description: 'Summarize the conversation'},
  },
  {
    id: 'translate',
    label: 'translate',
    auxiliaryData: {description: 'Translate text to another language'},
  },
  {
    id: 'search',
    label: 'search',
    auxiliaryData: {description: 'Search the web or documents'},
  },
  {
    id: 'code',
    label: 'code',
    auxiliaryData: {description: 'Generate or explain code'},
  },
  {
    id: 'help',
    label: 'help',
    auxiliaryData: {description: 'Show available commands'},
  },
];
