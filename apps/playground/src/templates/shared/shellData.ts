// Data transcribed from the CLI AppShell templates.
export const MENUS = [
  {
    "label": "File",
    "groups": [
      [
        [
          "New File",
          "⌘N"
        ],
        [
          "New Window",
          "⇧⌘N"
        ]
      ],
      [
        [
          "Open...",
          "⌘O"
        ],
        [
          "Save",
          "⌘S"
        ],
        [
          "Save As...",
          "⇧⌘S"
        ]
      ],
      [
        [
          "Close Editor",
          "⌘W"
        ]
      ]
    ]
  },
  {
    "label": "Edit",
    "groups": [
      [
        [
          "Undo",
          "⌘Z"
        ],
        [
          "Redo",
          "⇧⌘Z"
        ]
      ],
      [
        [
          "Cut",
          "⌘X"
        ],
        [
          "Copy",
          "⌘C"
        ],
        [
          "Paste",
          "⌘V"
        ]
      ],
      [
        [
          "Find",
          "⌘F"
        ]
      ]
    ]
  },
  {
    "label": "View",
    "groups": [
      [
        [
          "Command Palette",
          "⇧⌘P"
        ]
      ],
      [
        [
          "Explorer",
          "⇧⌘E"
        ],
        [
          "Search",
          "⇧⌘F"
        ]
      ],
      [
        [
          "Toggle Terminal",
          "⌃`"
        ],
        [
          "Zen Mode",
          "⌘K"
        ]
      ]
    ]
  },
  {
    "label": "Window",
    "groups": [
      [
        [
          "Minimize",
          "⌘M"
        ],
        [
          "Zoom",
          ""
        ]
      ],
      [
        [
          "Next Tab",
          "⌃⇥"
        ],
        [
          "Previous Tab",
          "⌃⇧⇥"
        ]
      ],
      [
        [
          "Bring All to Front",
          ""
        ]
      ]
    ]
  },
  {
    "label": "Help",
    "groups": [
      [
        [
          "Documentation",
          ""
        ],
        [
          "Release Notes",
          ""
        ],
        [
          "Report Issue",
          ""
        ],
        [
          "About",
          ""
        ]
      ]
    ]
  }
] as const;

export const CODE_LINES = [
  "38%",
  "62%",
  "54%",
  "0%",
  "46%",
  "70%",
  "58%",
  "34%",
  "0%",
  "50%",
  "66%",
  "42%",
  "60%",
  "28%"
] as const;

export const EDITOR_TABS = [
  "AppShell.tsx",
  "TopNav.tsx",
  "theme.ts"
] as const;

export const COMMANDS = [
  {
    "id": "new-file",
    "label": "New File"
  },
  {
    "id": "open-file",
    "label": "Open File…"
  },
  {
    "id": "save-all",
    "label": "Save All"
  },
  {
    "id": "find-in-files",
    "label": "Find in Files"
  },
  {
    "id": "toggle-terminal",
    "label": "Toggle Terminal"
  },
  {
    "id": "go-to-symbol",
    "label": "Go to Symbol…"
  },
  {
    "id": "appshell",
    "label": "AppShell.tsx"
  },
  {
    "id": "topnav",
    "label": "TopNav.tsx"
  },
  {
    "id": "sidenav",
    "label": "SideNav.tsx"
  },
  {
    "id": "use-theme",
    "label": "useTheme.ts"
  },
  {
    "id": "theme",
    "label": "theme.ts"
  }
] as const;

export const WORKSPACES = [
  {
    "name": "Personal",
    "icon": "UserIcon",
    "chats": [
      {
        "label": "Weekend trip planning",
        "status": "success",
        "statusLabel": "Active"
      },
      {
        "label": "Recipe ideas for the week",
        "status": "neutral",
        "statusLabel": "Idle"
      },
      {
        "label": "Book recommendations",
        "status": "warning",
        "statusLabel": "Needs review"
      },
      {
        "label": "Home workout plan",
        "status": "neutral",
        "statusLabel": "Idle"
      }
    ]
  },
  {
    "name": "Acme Corp",
    "icon": "BuildingIcon",
    "chats": [
      {
        "label": "Q3 roadmap draft",
        "status": "accent",
        "statusLabel": "In progress"
      },
      {
        "label": "Customer onboarding flow",
        "status": "success",
        "statusLabel": "Active"
      },
      {
        "label": "Pricing strategy review",
        "status": "warning",
        "statusLabel": "Needs review"
      },
      {
        "label": "Standup summary",
        "status": "neutral",
        "statusLabel": "Idle"
      }
    ]
  },
  {
    "name": "Open Source",
    "icon": "CodeIcon",
    "chats": [
      {
        "label": "StyleX migration notes",
        "status": "accent",
        "statusLabel": "In progress"
      },
      {
        "label": "Skeleton loading states",
        "status": "success",
        "statusLabel": "Active"
      },
      {
        "label": "Accessibility audit",
        "status": "error",
        "statusLabel": "Blocked"
      },
      {
        "label": "Release notes v4.0",
        "status": "neutral",
        "statusLabel": "Idle"
      }
    ]
  }
] as const;

export const SELECTED_CHAT = "StyleX migration notes" as const;

export const MESSAGES = [
  {
    "role": "assistant",
    "width": "78%",
    "height": 104
  },
  {
    "role": "user",
    "width": "48%",
    "height": 48
  },
  {
    "role": "assistant",
    "width": "64%",
    "height": 132
  },
  {
    "role": "user",
    "width": "38%",
    "height": 40
  }
] as const;

export const SHOP_ITEMS = [
  {
    "name": "New Arrivals",
    "tagline": "The latest drops",
    "icon": "SparklesIcon"
  },
  {
    "name": "Womenswear",
    "tagline": "Dresses, knitwear & more",
    "icon": "SwatchIcon"
  },
  {
    "name": "Menswear",
    "tagline": "Shirts, tailoring & more",
    "icon": "TagIcon"
  },
  {
    "name": "Home",
    "tagline": "Bedding, lighting & décor",
    "icon": "HouseIcon"
  },
  {
    "name": "Beauty",
    "tagline": "Skincare, fragrance & makeup",
    "icon": "EmojiIcon"
  },
  {
    "name": "Accessories",
    "tagline": "Bags, hats & sunglasses",
    "icon": "ShoppingBagIcon"
  },
  {
    "name": "Sale",
    "tagline": "Up to 50% off",
    "icon": "DiscountIcon"
  },
  {
    "name": "Gift Cards",
    "tagline": "The perfect present",
    "icon": "GiftIcon"
  }
] as const;

export const BRAND_ITEMS = [
  {
    "name": "Aether",
    "tagline": "Performance essentials",
    "icon": "SparklesIcon"
  },
  {
    "name": "Northwind",
    "tagline": "Outdoor & technical",
    "icon": "CloudIcon"
  },
  {
    "name": "Loomwell",
    "tagline": "Everyday knitwear",
    "icon": "BoltIcon"
  },
  {
    "name": "Verdant",
    "tagline": "Sustainable basics",
    "icon": "SunIcon"
  },
  {
    "name": "Studio Mara",
    "tagline": "Modern tailoring",
    "icon": "StarIcon"
  },
  {
    "name": "Atelier Kos",
    "tagline": "Limited ateliers",
    "icon": "FireIcon"
  },
  {
    "name": "Rue & Co",
    "tagline": "City streetwear",
    "icon": "GlobeIcon"
  },
  {
    "name": "Halden",
    "tagline": "Minimal staples",
    "icon": "MoonIcon"
  }
] as const;

export const CATEGORY_TILES = [
  "New Arrivals",
  "Womenswear",
  "Menswear",
  "Home & Living",
  "Beauty",
  "Accessories"
] as const;
