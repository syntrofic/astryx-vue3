// Data transcribed from the CLI settings-dialog template.
export const initialSettings = {
  "displayName": "Alex Johnson",
  "jobTitle": "Product designer",
  "pronouns": "they",
  "showLocalTime": true,
  "presence": "available",
  "twoFactor": true,
  "billingEmail": "billing@example.com",
  "emailInvoices": true,
  "theme": "system",
  "accent": "blue",
  "font": "system",
  "density": "comfortable",
  "reduceMotion": false,
  "emailMentions": true,
  "emailComments": false,
  "weeklyDigest": true,
  "desktopAlerts": true,
  "notificationSounds": false,
  "quietHours": "none",
  "language": "en-US",
  "region": "US",
  "timezone": "PT",
  "weekStart": "sun",
  "discoverable": true,
  "readReceipts": true,
  "activityStatus": false,
  "personalization": true,
  "apiAccess": false,
  "webhookUrl": "",
  "earlyAccess": false,
  "verboseLogging": false
};

export const panelGroups = [
  {
    "label": "Account",
    "panels": [
      {
        "id": "profile",
        "label": "Profile",
        "description": "How you appear to everyone else in the workspace.",
        "icon": "UserCircleIcon"
      },
      {
        "id": "security",
        "label": "Login & security",
        "description": "Sign-in methods and the devices signed in right now.",
        "icon": "LockIcon"
      },
      {
        "id": "billing",
        "label": "Billing",
        "description": "Your plan, seats, and where invoices are sent.",
        "icon": "CreditCardIcon"
      }
    ]
  },
  {
    "label": "Workspace",
    "panels": [
      {
        "id": "appearance",
        "label": "Appearance",
        "description": "Theme and density for this browser.",
        "icon": "PaintBrushIcon"
      },
      {
        "id": "notifications",
        "label": "Notifications",
        "description": "What reaches you, and where it arrives.",
        "icon": "NotificationIcon"
      },
      {
        "id": "shortcuts",
        "label": "Keyboard shortcuts",
        "description": "Rebind or switch off any shortcut on this surface.",
        "icon": "KeyboardIcon"
      },
      {
        "id": "language",
        "label": "Language & region",
        "description": "Language, formats, and time zone.",
        "icon": "GlobeIcon"
      }
    ]
  },
  {
    "label": "Advanced",
    "panels": [
      {
        "id": "privacy",
        "label": "Privacy",
        "description": "What you share, and what we keep.",
        "icon": "ShieldIcon"
      },
      {
        "id": "integrations",
        "label": "Connected apps",
        "description": "Services with access to this workspace.",
        "icon": "IntegrationIcon"
      },
      {
        "id": "developer",
        "label": "Developer",
        "description": "API access and pre-release features.",
        "icon": "CodeIcon"
      }
    ]
  }
];

export const searchCatalog = [
  {
    "title": "Display name",
    "description": "The name shown on your posts and comments",
    "panel": "profile",
    "icon": "UserCircleIcon"
  },
  {
    "title": "Two-factor authentication",
    "description": "Require a second step when signing in",
    "panel": "security",
    "icon": "KeyIcon"
  },
  {
    "title": "Active sessions",
    "description": "Devices currently signed in to this account",
    "panel": "security",
    "icon": "DesktopIcon"
  },
  {
    "title": "Plan",
    "description": "Your current subscription and seat count",
    "panel": "billing",
    "icon": "CreditCardIcon"
  },
  {
    "title": "Color theme",
    "description": "Light, dark, or follow the system",
    "panel": "appearance",
    "icon": "PaintBrushIcon"
  },
  {
    "title": "Interface density",
    "description": "How much breathing room rows and lists get",
    "panel": "appearance",
    "icon": "PaintBrushIcon"
  },
  {
    "title": "Email notifications",
    "description": "Mentions, comments, and the weekly digest",
    "panel": "notifications",
    "icon": "MailIcon"
  },
  {
    "title": "Quiet hours",
    "description": "Hold desktop notifications until the morning",
    "panel": "notifications",
    "icon": "ClockIcon"
  },
  {
    "title": "Keyboard shortcuts",
    "description": "Rebind a shortcut, or switch one off",
    "panel": "shortcuts",
    "icon": "KeyboardIcon"
  },
  {
    "title": "Time zone",
    "description": "Used for scheduling and timestamps",
    "panel": "language",
    "icon": "GlobeIcon"
  },
  {
    "title": "Read receipts",
    "description": "Let people see when you have read a message",
    "panel": "privacy",
    "icon": "ShieldIcon"
  },
  {
    "title": "Export my data",
    "description": "Download everything this account holds",
    "panel": "privacy",
    "icon": "DownloadIcon"
  },
  {
    "title": "Connected apps",
    "description": "Calendar, storage, and chat integrations",
    "panel": "integrations",
    "icon": "IntegrationIcon"
  },
  {
    "title": "API access",
    "description": "Personal access tokens and webhooks",
    "panel": "developer",
    "icon": "CodeIcon"
  }
];

export const shortcuts = [
  {
    "id": "search",
    "label": "Search everything",
    "icon": "SearchIcon",
    "binding": {
      "mod": true,
      "key": "k"
    }
  },
  {
    "id": "new",
    "label": "New item",
    "icon": "ComposeIcon",
    "binding": {
      "mod": true,
      "key": "n"
    }
  },
  {
    "id": "save",
    "label": "Save",
    "icon": "SaveIcon",
    "binding": {
      "mod": true,
      "key": "s"
    }
  },
  {
    "id": "settings",
    "label": "Open settings",
    "icon": "SettingsIcon",
    "binding": {
      "mod": true,
      "key": ","
    }
  },
  {
    "id": "sidebar",
    "label": "Toggle the sidebar",
    "icon": "PanelLeftIcon",
    "binding": {
      "mod": true,
      "shift": true,
      "key": "b"
    }
  },
  {
    "id": "help",
    "label": "Shortcut cheat sheet",
    "icon": "HelpIcon",
    "binding": {
      "shift": true,
      "key": "?"
    }
  }
];

export const fonts = [
  {
    "value": "system",
    "label": "System",
    "stack": "var(--font-family-body)"
  },
  {
    "value": "serif",
    "label": "Serif",
    "stack": "Georgia, \"Times New Roman\", serif"
  },
  {
    "value": "mono",
    "label": "Monospace",
    "stack": "var(--font-family-code)"
  }
];

export const themes = [
  {
    "value": "light",
    "label": "Light",
    "scheme": "light",
    "icon": "SunIcon"
  },
  {
    "value": "dark",
    "label": "Dark",
    "scheme": "dark",
    "icon": "MoonIcon"
  },
  {
    "value": "system",
    "label": "System",
    "scheme": "system",
    "icon": "DesktopIcon"
  }
];

export const panelCards = {
  "profile": [
    {
      "title": "Identity",
      "rows": [
        {
          "title": "Display name",
          "description": "Shown on your posts, comments, and mentions.",
          "icon": "UserIcon",
          "badges": [],
          "kind": "TextInput",
          "key": "displayName",
          "label": "Display name"
        },
        {
          "title": "Job title",
          "description": "Appears under your name on your profile card.",
          "icon": "WorkIcon",
          "badges": [],
          "kind": "TextInput",
          "key": "jobTitle",
          "label": "Job title"
        },
        {
          "title": "Pronouns",
          "icon": "TagIcon",
          "badges": [],
          "kind": "Selector",
          "key": "pronouns",
          "label": "Pronouns",
          "choices": [
            {
              "value": "none",
              "label": "Not specified"
            },
            {
              "value": "they",
              "label": "they/them"
            },
            {
              "value": "she",
              "label": "she/her"
            },
            {
              "value": "he",
              "label": "he/him"
            }
          ]
        }
      ]
    },
    {
      "title": "Availability",
      "rows": [
        {
          "title": "Show my local time",
          "description": "Helps people across time zones pick a sane hour.",
          "icon": "ClockIcon",
          "badges": [],
          "kind": "Switch",
          "key": "showLocalTime",
          "label": "Show my local time"
        },
        {
          "title": "Presence",
          "icon": "SignalIcon",
          "badges": [],
          "kind": "Selector",
          "key": "presence",
          "label": "Presence",
          "choices": [
            {
              "value": "available",
              "label": "Available"
            },
            {
              "value": "busy",
              "label": "Busy"
            },
            {
              "value": "away",
              "label": "Away"
            }
          ]
        }
      ]
    }
  ],
  "security": [
    {
      "title": "Sign-in",
      "rows": [
        {
          "title": "Password",
          "description": "Last changed 4 months ago.",
          "icon": "KeyIcon",
          "badges": [],
          "kind": "Button",
          "label": "Change",
          "variant": "secondary",
          "actionText": "Demo: changing the password would start here"
        },
        {
          "title": "Two-factor authentication",
          "description": "Ask for a code from your authenticator app at sign-in.",
          "icon": "ShieldIcon",
          "badges": [
            "Recommended"
          ],
          "kind": "Switch",
          "key": "twoFactor",
          "label": "Two-factor authentication"
        },
        {
          "title": "Passkeys",
          "description": "No passkeys yet.",
          "icon": "FingerprintIcon",
          "badges": [],
          "kind": "Button",
          "label": "Add passkey",
          "variant": "secondary",
          "actionText": "Demo: adding a passkey would start here"
        }
      ]
    },
    {
      "title": "Active sessions",
      "rows": [
        {
          "title": "MacBook Pro · Chrome",
          "description": "San Francisco, California · Active now",
          "icon": "DesktopIcon",
          "badges": [
            "This device"
          ]
        },
        {
          "title": "iPhone 15 · Safari",
          "description": "San Francisco, California · 2 hours ago",
          "icon": "MobileIcon",
          "badges": [],
          "kind": "Button",
          "label": "Sign out",
          "variant": "ghost",
          "actionText": "Demo: iPhone 15 · Safari would be signed out here"
        },
        {
          "title": "Windows · Edge",
          "description": "Austin, Texas · March 30 at 19:31",
          "icon": "DesktopIcon",
          "badges": [],
          "kind": "Button",
          "label": "Sign out",
          "variant": "ghost",
          "actionText": "Demo: Windows · Edge would be signed out here"
        }
      ]
    }
  ],
  "billing": [
    {
      "title": "Plan",
      "rows": [
        {
          "title": "Current plan",
          "description": "$12 per seat, per month. Renews on April 1.",
          "icon": "PackageIcon",
          "badges": [
            "Team"
          ],
          "kind": "Button",
          "label": "Upgrade",
          "variant": "primary",
          "actionText": "Demo: the plan upgrade would start here"
        },
        {
          "title": "Seats",
          "description": "18 of 25 seats in use.",
          "icon": "UsersIcon",
          "badges": [],
          "kind": "Button",
          "label": "Manage seats",
          "variant": "secondary",
          "actionText": "Demo: seat management would open here"
        }
      ]
    },
    {
      "title": "Invoices",
      "rows": [
        {
          "title": "Billing email",
          "description": "Where receipts and payment failures are sent.",
          "icon": "MailIcon",
          "badges": [],
          "kind": "TextInput",
          "key": "billingEmail",
          "label": "Billing email"
        },
        {
          "title": "Email invoices",
          "description": "Send a PDF copy every time we charge the card.",
          "icon": "DiscountIcon",
          "badges": [],
          "kind": "Switch",
          "key": "emailInvoices",
          "label": "Email invoices"
        },
        {
          "title": "Payment method",
          "description": "Visa ending 4242 · Expires 09/28",
          "icon": "CreditCardIcon",
          "badges": [],
          "kind": "Button",
          "label": "Update",
          "variant": "secondary",
          "actionText": "Demo: updating the payment method would start here"
        }
      ]
    }
  ],
  "appearance": [
    {
      "rows": [
        {
          "title": "Color theme",
          "description": "Applies to this browser only.",
          "icon": "PaintBrushIcon",
          "badges": [],
          "kind": "theme"
        },
        {
          "title": "Accent color",
          "description": "Used for links, selection, and primary buttons.",
          "icon": "SwatchIcon",
          "badges": [],
          "kind": "Selector",
          "key": "accent",
          "label": "Accent color",
          "choices": [
            {
              "value": "blue",
              "label": "Blue"
            },
            {
              "value": "teal",
              "label": "Teal"
            },
            {
              "value": "purple",
              "label": "Purple"
            },
            {
              "value": "orange",
              "label": "Orange"
            }
          ]
        }
      ]
    },
    {
      "title": "Typography",
      "rows": [
        {
          "title": "Interface font",
          "description": "Menus, labels, and message text.",
          "icon": "DocumentIcon",
          "badges": [],
          "kind": "Selector",
          "key": "font",
          "label": "Interface font",
          "choices": [
            {
              "value": "system",
              "label": "System"
            },
            {
              "value": "serif",
              "label": "Serif"
            },
            {
              "value": "mono",
              "label": "Monospace"
            }
          ]
        }
      ]
    },
    {
      "title": "Layout",
      "rows": [
        {
          "title": "Interface density",
          "description": "How much breathing room rows and lists get.",
          "icon": "MenuIcon",
          "badges": [],
          "kind": "SegmentedControl",
          "key": "density",
          "label": "Interface density",
          "choices": [
            {
              "value": "comfortable",
              "label": "Comfortable"
            },
            {
              "value": "compact",
              "label": "Compact"
            }
          ]
        },
        {
          "title": "Reduce motion",
          "description": "Skip transitions and animated transforms.",
          "icon": "RaiseHandIcon",
          "badges": [],
          "kind": "Switch",
          "key": "reduceMotion",
          "label": "Reduce motion"
        }
      ]
    }
  ],
  "notifications": [
    {
      "title": "Email",
      "rows": [
        {
          "title": "Mentions",
          "description": "Someone types your name.",
          "icon": "MentionIcon",
          "badges": [],
          "kind": "Switch",
          "key": "emailMentions",
          "label": "Email me about mentions"
        },
        {
          "title": "Comments",
          "description": "Replies on threads you are part of.",
          "icon": "ConversationIcon",
          "badges": [],
          "kind": "Switch",
          "key": "emailComments",
          "label": "Email me about comments"
        },
        {
          "title": "Weekly digest",
          "description": "One summary every Monday morning.",
          "icon": "MailIcon",
          "badges": [],
          "kind": "Switch",
          "key": "weeklyDigest",
          "label": "Send the weekly digest"
        }
      ]
    },
    {
      "title": "Desktop",
      "rows": [
        {
          "title": "Desktop notifications",
          "description": "Requires permission from your browser.",
          "icon": "DesktopIcon",
          "badges": [],
          "kind": "Switch",
          "key": "desktopAlerts",
          "label": "Desktop notifications"
        },
        {
          "title": "Play a sound",
          "icon": "AudioIcon",
          "badges": [],
          "kind": "Switch",
          "key": "notificationSounds",
          "label": "Play a sound"
        },
        {
          "title": "Quiet hours",
          "description": "Hold notifications and deliver them in the morning.",
          "icon": "ClockIcon",
          "badges": [],
          "kind": "Selector",
          "key": "quietHours",
          "label": "Quiet hours",
          "choices": [
            {
              "value": "none",
              "label": "Off"
            },
            {
              "value": "evening",
              "label": "18:00 – 09:00"
            },
            {
              "value": "night",
              "label": "22:00 – 07:00"
            }
          ]
        }
      ]
    }
  ],
  "shortcuts": [
    {
      "title": "Shortcuts",
      "rows": []
    }
  ],
  "language": [
    {
      "title": "Language & region",
      "rows": [
        {
          "title": "Language",
          "description": "Used across menus, buttons, and email.",
          "icon": "LanguageIcon",
          "badges": [],
          "kind": "Selector",
          "key": "language",
          "label": "Language",
          "choices": [
            {
              "value": "en-US",
              "label": "English (US)"
            },
            {
              "value": "en-GB",
              "label": "English (UK)"
            },
            {
              "value": "fr",
              "label": "Français"
            },
            {
              "value": "de",
              "label": "Deutsch"
            },
            {
              "value": "ja",
              "label": "日本語"
            }
          ]
        },
        {
          "title": "Region format",
          "description": "Dates, numbers, and currency.",
          "icon": "LocationIcon",
          "badges": [],
          "kind": "Selector",
          "key": "region",
          "label": "Region format",
          "choices": [
            {
              "value": "US",
              "label": "United States"
            },
            {
              "value": "GB",
              "label": "United Kingdom"
            },
            {
              "value": "DE",
              "label": "Germany"
            },
            {
              "value": "JP",
              "label": "Japan"
            }
          ]
        },
        {
          "title": "Time zone",
          "description": "Used for scheduling and every timestamp you see.",
          "icon": "GlobeIcon",
          "badges": [],
          "kind": "Selector",
          "key": "timezone",
          "label": "Time zone",
          "choices": [
            {
              "value": "PT",
              "label": "Pacific (GMT-08:00)"
            },
            {
              "value": "MT",
              "label": "Mountain (GMT-07:00)"
            },
            {
              "value": "CT",
              "label": "Central (GMT-06:00)"
            },
            {
              "value": "ET",
              "label": "Eastern (GMT-05:00)"
            },
            {
              "value": "UTC",
              "label": "UTC (GMT+00:00)"
            }
          ]
        },
        {
          "title": "Start the week on",
          "icon": "ScheduleIcon",
          "badges": [],
          "kind": "SegmentedControl",
          "key": "weekStart",
          "label": "Start the week on",
          "choices": [
            {
              "value": "sun",
              "label": "Sunday"
            },
            {
              "value": "mon",
              "label": "Monday"
            }
          ]
        }
      ]
    }
  ],
  "privacy": [
    {
      "title": "Visibility",
      "rows": [
        {
          "title": "Discoverable by email",
          "description": "Let people find your profile by searching your address.",
          "icon": "SearchIcon",
          "badges": [],
          "kind": "Switch",
          "key": "discoverable",
          "label": "Discoverable by email"
        },
        {
          "title": "Read receipts",
          "description": "Show people when you have read their message.",
          "icon": "EyeIcon",
          "badges": [],
          "kind": "Switch",
          "key": "readReceipts",
          "label": "Read receipts"
        },
        {
          "title": "Activity status",
          "description": "Show a green dot while you are online.",
          "icon": "SignalIcon",
          "badges": [],
          "kind": "Switch",
          "key": "activityStatus",
          "label": "Activity status"
        }
      ]
    },
    {
      "title": "Your data",
      "rows": [
        {
          "title": "Personalized suggestions",
          "description": "Use your activity to rank what you see first.",
          "icon": "SparklesIcon",
          "badges": [],
          "kind": "Switch",
          "key": "personalization",
          "label": "Personalized suggestions"
        },
        {
          "title": "Export my data",
          "description": "We will email a download link within 24 hours.",
          "icon": "DownloadIcon",
          "badges": [],
          "kind": "Button",
          "label": "Request export",
          "variant": "secondary",
          "actionText": "Demo: a data export request would be sent here"
        },
        {
          "title": "Delete my account",
          "description": "Permanent, and it takes the workspace with it.",
          "icon": "DeleteIcon",
          "badges": [],
          "kind": "Button",
          "label": "Delete",
          "variant": "destructive",
          "actionText": "Demo: your account would be deleted here"
        }
      ]
    }
  ],
  "integrations": [
    {
      "title": "Connected apps",
      "rows": [
        {
          "title": "Calendar",
          "description": "Connected as alex@example.com",
          "icon": "ScheduleIcon",
          "badges": [],
          "kind": "Button",
          "label": "Disconnect",
          "variant": "ghost",
          "actionText": "Demo: Calendar would be disconnected here"
        },
        {
          "title": "File storage",
          "description": "Attach files straight from your drive.",
          "icon": "FolderIcon",
          "badges": [],
          "kind": "Button",
          "label": "Connect",
          "variant": "secondary",
          "actionText": "Demo: File storage would be connected here"
        },
        {
          "title": "Chat",
          "description": "Post updates to a channel when work ships.",
          "icon": "ConversationIcon",
          "badges": [],
          "kind": "Button",
          "label": "Connect",
          "variant": "secondary",
          "actionText": "Demo: Chat would be connected here"
        }
      ]
    }
  ],
  "developer": [
    {
      "title": "API",
      "rows": [
        {
          "title": "API access",
          "description": "Issue tokens that act on your behalf.",
          "icon": "CodeIcon",
          "badges": [],
          "kind": "Switch",
          "key": "apiAccess",
          "label": "API access"
        },
        {
          "title": "Webhook URL",
          "description": "We POST an event here whenever something changes.",
          "icon": "LinkIcon",
          "badges": [],
          "kind": "TextInput",
          "key": "webhookUrl",
          "label": "Webhook URL",
          "placeholder": "https://example.com/hooks"
        }
      ]
    },
    {
      "title": "Pre-release",
      "rows": [
        {
          "title": "Early access features",
          "description": "Unfinished work, turned on for your account only.",
          "icon": "ExperimentIcon",
          "badges": [
            "Beta"
          ],
          "kind": "Switch",
          "key": "earlyAccess",
          "label": "Early access features"
        },
        {
          "title": "Verbose logging",
          "description": "Write a detailed trace to the browser console.",
          "icon": "DocumentSearchIcon",
          "badges": [],
          "kind": "Switch",
          "key": "verboseLogging",
          "label": "Verbose logging"
        }
      ]
    }
  ]
};
