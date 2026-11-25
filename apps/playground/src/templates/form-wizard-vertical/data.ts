// Data transcribed from the CLI page template.
export const STEPS = [
  {
    "label": "Author profile",
    "description": "Create the profile readers see on your books.",
    "help": [
      "Shared across every book you publish.",
      "Edits here reach titles already on sale.",
      "Readers see this before they see the book."
    ]
  },
  {
    "label": "Book details",
    "description": "Add the metadata that helps readers discover the book.",
    "help": [
      "Everything here feeds search and the store page.",
      "The cover and title are judged first.",
      "All of it stays editable after publishing."
    ]
  },
  {
    "label": "Distribution",
    "description": "Choose where, when, and at what price the book goes on sale.",
    "help": [
      "Territory and price take effect at release.",
      "Moving a date earlier needs a fresh review.",
      "Pre-orders open once the book clears review."
    ]
  },
  {
    "label": "Payouts and agreements",
    "description": "Link a payout account and accept the publishing terms.",
    "help": [
      "Royalties accrue from the release date.",
      "They pay out only once an account is linked.",
      "Linking late delays the money, never loses it."
    ]
  },
  {
    "label": "Finalize and submit",
    "description": "Confirm the audio is ready and send the book for review.",
    "help": [
      "Nothing is final until you submit.",
      "Metadata stays editable during review.",
      "Replacing the audio restarts the queue."
    ]
  }
] as const;

export const FIELD_HELP = {
  "authorName": [
    "Shown on the book page and in search results.",
    "Use the name readers already know you by."
  ],
  "penName": [
    "Replaces your display name everywhere readers look.",
    "Your legal name stays on the payout account."
  ],
  "bio": [
    "The first sentence shows in search before readers expand it.",
    "Lead with what you write, not where you studied."
  ],
  "title": [
    "Matched against reader searches exactly as typed.",
    "Leave series and volume out — they have their own fields."
  ],
  "subtitle": [
    "Optional, and set in smaller type beneath the title.",
    "Good for a hook, poor for a second title."
  ],
  "edition": [
    "Only needed if an earlier edition is already in the store.",
    "Editions are listed together rather than competing."
  ],
  "language": [
    "The language of the audio, not of this form.",
    "Decides which regional stores list the book."
  ],
  "series": [
    "Books sharing a name are grouped and recommended in order.",
    "The name has to match earlier books exactly."
  ],
  "blurb": [
    "Readers see the first two lines before a \"more\" link.",
    "The hook has to land early."
  ],
  "seriesNumber": [
    "Sets the reading order within the series.",
    "Readers of an earlier book are offered the next number."
  ],
  "releaseDate": [
    "Review takes up to five business days, so leave room.",
    "Pre-orders open as soon as the book clears review."
  ],
  "price": [
    "Set before local tax and store adjustments.",
    "Some territories will show a slightly different number."
  ],
  "stripe": [
    "Payouts run monthly, about 60 days after the month of sale.",
    "You can link the account after submitting."
  ],
  "confirm": [
    "Confirming locks the audio for review.",
    "Metadata stays editable; new audio restarts the queue."
  ]
} as const;

export const LANGUAGES = [
  {
    "value": "en",
    "label": "English"
  },
  {
    "value": "es",
    "label": "Spanish"
  },
  {
    "value": "fr",
    "label": "French"
  },
  {
    "value": "de",
    "label": "German"
  },
  {
    "value": "pt",
    "label": "Portuguese"
  },
  {
    "value": "ja",
    "label": "Japanese"
  }
] as const;

export const CATEGORIES = [
  {
    "value": "mystery",
    "label": "Mystery & Thriller"
  },
  {
    "value": "literary",
    "label": "Literary Fiction"
  },
  {
    "value": "scifi",
    "label": "Science Fiction"
  },
  {
    "value": "romance",
    "label": "Romance"
  },
  {
    "value": "history",
    "label": "History"
  },
  {
    "value": "biography",
    "label": "Biography & Memoir"
  },
  {
    "value": "business",
    "label": "Business"
  },
  {
    "value": "selfhelp",
    "label": "Self-help"
  }
] as const;

export const TERRITORIES = [
  {
    "value": "us",
    "label": "United States"
  },
  {
    "value": "ca",
    "label": "Canada"
  },
  {
    "value": "uk",
    "label": "United Kingdom"
  },
  {
    "value": "eu",
    "label": "European Union"
  },
  {
    "value": "au",
    "label": "Australia & New Zealand"
  },
  {
    "value": "jp",
    "label": "Japan"
  }
] as const;

export const CURRENCIES = [
  {
    "value": "usd",
    "label": "USD — US Dollar"
  },
  {
    "value": "eur",
    "label": "EUR — Euro"
  },
  {
    "value": "gbp",
    "label": "GBP — British Pound"
  }
] as const;

export const AGREEMENTS = [
  {
    "value": "distribution",
    "label": "Distribution Agreement",
    "description": "Grants non-exclusive rights to distribute in the territories you selected."
  },
  {
    "value": "content",
    "label": "Content Policy",
    "description": "Confirms the recording is yours to publish and meets the content guidelines."
  },
  {
    "value": "tax",
    "label": "Tax certification (W-9 / W-8BEN)",
    "description": "Required before the first payout can be released."
  }
] as const;

export const CHAPTERS = [
  {
    "title": "Prologue — The Last Train",
    "duration": "11:04"
  },
  {
    "title": "1. What Margot Knew",
    "duration": "38:22"
  },
  {
    "title": "2. The Second Letter",
    "duration": "41:15"
  },
  {
    "title": "3. Aldergate",
    "duration": "35:48"
  },
  {
    "title": "4. A Very Ordinary Tuesday",
    "duration": "44:03"
  },
  {
    "title": "Epilogue",
    "duration": "09:37"
  }
] as const;

export const TOTAL_RUNTIME = "3 h 20 m" as const;

export const MIN_DESCRIPTION = 120 as const;

export const MAX_CATEGORIES = 3 as const;
