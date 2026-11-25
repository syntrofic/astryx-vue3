// Demo fixtures from the official course-detail template.
export const COURSE = {
  title: 'Applied AI: Build with Language Models',
  level: 'Intermediate',
  language: 'English',
  rating: 4.8,
  ratingCount: 1284,
  learnerCount: '12,840',
  lessonCount: 13,
  runtime: '4h 07m',
  price: 89,
  compareAt: 129,
  about:
    'Most courses show you what a model can do. This one makes you build the three features every product team is asked for — retrieval that answers the right question, output you can hand to other code, and an evaluation harness that catches regressions before your users do. Every module ends in something that runs; the reviewed project is a working extraction pipeline you can adapt.',
  skills: [
    'Retrieval-augmented generation',
    'Structured output',
    'Evaluation harnesses',
    'Prompt design',
    'Vector search',
  ],
};

export const MODULES = [
  {
    id: 'foundations',
    title: 'Foundations and tooling',
    meta: '3 lessons · 48 min',
    lessons: [
      {
        title: 'What a language model can and cannot promise',
        duration: '12 min',
      },
      {
        title: 'The working setup: SDK, keys, and a scratchpad',
        duration: '18 min',
      },
      {title: 'Tokens, temperature, and the cost dial', duration: '18 min'},
    ],
  },
  {
    id: 'retrieval',
    title: 'Retrieval that answers the question',
    meta: '4 lessons · 76 min',
    lessons: [
      {
        title: 'Chunking strategies that survive real documents',
        duration: '21 min',
      },
      {title: 'Vector search from first principles', duration: '19 min'},
      {title: 'Rerankers and the relevance ceiling', duration: '18 min'},
      {title: 'When the model should say it found nothing', duration: '18 min'},
    ],
  },
  {
    id: 'output',
    title: 'Structured output you can hand to code',
    meta: '3 lessons · 64 min',
    lessons: [
      {title: 'Schemas as contracts, not suggestions', duration: '22 min'},
      {title: 'Validation, repair, and retry loops', duration: '21 min'},
      {title: 'Streaming partial results into a UI', duration: '21 min'},
    ],
  },
  {
    id: 'evaluation',
    title: 'The evaluation harness',
    meta: '3 lessons · 59 min',
    lessons: [
      {title: 'Golden sets and where they come from', duration: '20 min'},
      {title: 'Scoring retrieval and generation apart', duration: '19 min'},
      {title: 'Regression gates in continuous integration', duration: '20 min'},
    ],
  },
];

export const INCLUDES = [
  'Lifetime access to 13 lessons and all future revisions',
  'The reviewed project: a working extraction pipeline',
  'A graded certificate of completion',
  'Offline downloads for every lesson',
];

export const INSTRUCTOR = {
  name: 'Gabriela Fernández',
  role: 'Applied AI engineer, formerly search infrastructure',
  portrait: '/template-assets/DATA-Gabriela-Fernandez.png',
  learners: '12,840',
  courses: '4',
  rating: '4.9',
  bio: 'Gabriela spent nine years building retrieval systems at scale before language models landed on her desk. She has shipped the exact pipeline this course teaches — twice, in production, with the scars to prove which parts matter.',
};

export const ASPECTS = [
  {label: 'Content depth', score: 4.9},
  {label: 'Practical exercises', score: 4.8},
  {label: 'Instructor clarity', score: 4.9},
  {label: 'Pacing', score: 4.6},
  {label: 'Materials and project', score: 4.7},
  {label: 'Community support', score: 4.5},
];

export const REVIEWS = [
  {
    name: 'Drew Young',
    avatar: '/template-assets/DATA-Drew-Young.png',
    date: 'Reviewed 2 weeks ago',
    rating: 5,
    body: 'The evaluation module alone is worth the price. I walked in with a half-working RAG demo and walked out with a harness that caught two regressions in our first sprint after launch.',
    helpful: 41,
  },
  {
    name: 'Jihoo Song',
    avatar: '/template-assets/DATA-Jihoo-Song.png',
    date: 'Reviewed a month ago',
    rating: 5,
    body: 'Gabriela explains rerankers better than the papers do. The chunking lesson changed how our team splits documentation, and the project review was concrete, not rubber-stamp.',
    helpful: 28,
  },
  {
    name: 'Ana Thomas',
    avatar: '/template-assets/DATA-Ana-Thomas.png',
    date: 'Reviewed 2 months ago',
    rating: 4,
    body: 'Dense but fair. I wanted more on fine-tuning and got none — the course is honest about scoping to what ships. The structured-output lessons replaced three fragile regex pipelines of mine.',
    helpful: 19,
  },
  {
    name: 'Pablo Morales',
    avatar: '/template-assets/DATA-Pablo-Morales.png',
    date: 'Reviewed 3 months ago',
    rating: 5,
    body: 'I have taken four applied-AI courses this year and finished one. This is the one. Every module ends in something that runs, exactly as promised, and the finish-date picker kept me honest about pacing.',
    helpful: 33,
  },
];

export const FAQS = [
  {
    q: 'Do I need production access to a language model?',
    a: 'No. Every exercise runs on a free-tier API key, and the project review accepts either the free tier or a local model. The course states where results differ between them.',
  },
  {
    q: 'How long do I have access?',
    a: 'Access is lifetime, including every future revision of the lessons. When the tooling shifts — and it will — the affected lessons are re-recorded rather than patched with errata.',
  },
  {
    q: 'What if the course is not right for me?',
    a: 'Every purchase carries a 30-day money-back guarantee, no questions and no forms beyond one click. Certificates already issued are yours to keep.',
  },
  {
    q: 'Is there a certificate?',
    a: 'Yes — a graded certificate issued when the reviewed project passes. It lists the pipeline you built, not just attendance.',
  },
];

export const COHORTS = [
  {
    id: 'march',
    date: 'Cohort of March 10',
    detail: 'Live reviews · 14 seats left',
  },
  {
    id: 'april',
    date: 'Cohort of April 7',
    detail: 'Live reviews · 6 seats left',
  },
];

// A fixed reference date keeps the computed finish date deterministic
// between server and client render.
const COHORT_START = new Date('2026-03-02T00:00:00');
const TOTAL_HOURS = 42;
export const PACE_MIN = 2;
export const PACE_MAX = 12;

export const fmt = (n: number) => `$${n.toFixed(0)}`;

export const finishFrom = (pace: number) => {
  const weeks = Math.max(1, Math.ceil(TOTAL_HOURS / pace));
  const finish = new Date(COHORT_START);
  finish.setDate(finish.getDate() + weeks * 7);
  return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} · finish around ${finish.toLocaleDateString(
    'en-US',
    {month: 'short', day: 'numeric'},
  )}`;
};
