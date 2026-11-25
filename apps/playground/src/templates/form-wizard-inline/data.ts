// Data transcribed from the CLI page template.
export const REPOS = [
  {
    "id": "web",
    "name": "northwind/web",
    "branch": "main",
    "packageManager": "pnpm 11",
    "lockfile": "pnpm-lock.yaml",
    "testRunner": "Vitest",
    "testCount": 1284,
    "description": "Marketing site and the signed-in dashboard."
  },
  {
    "id": "api",
    "name": "northwind/api",
    "branch": "main",
    "packageManager": "npm 10",
    "lockfile": "package-lock.json",
    "testRunner": "Jest",
    "testCount": 862,
    "description": "GraphQL gateway and the billing workers."
  },
  {
    "id": "design",
    "name": "northwind/design-system",
    "branch": "trunk",
    "packageManager": "pnpm 11",
    "lockfile": "pnpm-lock.yaml",
    "testRunner": "Vitest",
    "testCount": 431,
    "description": "Component library published to the internal registry."
  }
] as const;

export const TRIGGERS = [
  {
    "id": "pr",
    "label": "Pull requests",
    "description": "Every push to a branch with an open pull request."
  },
  {
    "id": "push",
    "label": "Pushes to the default branch",
    "description": "Direct commits and merges, after the fact."
  },
  {
    "id": "tag",
    "label": "Release tags",
    "description": "Tags matching v*, so a release is verified before it ships."
  }
] as const;

export const JOBS = [
  {
    "id": "lint",
    "label": "Lint",
    "description": "ESLint and Prettier over the changed files. Needs 1 GB.",
    "memoryGB": 1,
    "seconds": 74
  },
  {
    "id": "unit",
    "label": "Unit tests",
    "description": "The full suite, sharded across the available cores. Needs 2 GB.",
    "memoryGB": 2,
    "seconds": 203
  },
  {
    "id": "build",
    "label": "Production build",
    "description": "The build that would ship, with bundle size reported. Needs 2 GB.",
    "memoryGB": 2,
    "seconds": 126
  },
  {
    "id": "e2e",
    "label": "End-to-end tests",
    "description": "Playwright against a preview deployment. Needs 4 GB.",
    "memoryGB": 4,
    "seconds": 391
  }
] as const;

export const RUNNERS = [
  {
    "id": "small",
    "label": "Small",
    "memoryGB": 2,
    "cores": 2,
    "rate": "$0.008"
  },
  {
    "id": "medium",
    "label": "Medium",
    "memoryGB": 4,
    "cores": 4,
    "rate": "$0.016"
  },
  {
    "id": "large",
    "label": "Large",
    "memoryGB": 8,
    "cores": 8,
    "rate": "$0.032"
  }
] as const;

export const NODE_VERSIONS = [
  {
    "value": "22",
    "label": "Node 22 · Active LTS"
  },
  {
    "value": "20",
    "label": "Node 20 · Maintenance"
  },
  {
    "value": "24",
    "label": "Node 24 · Current"
  }
] as const;

export const STEP_META = [
  {
    "kind": "human",
    "label": "Repository"
  },
  {
    "kind": "human",
    "label": "Pipeline"
  },
  {
    "kind": "auto",
    "label": "Connect"
  },
  {
    "kind": "auto",
    "label": "Inspect the project"
  },
  {
    "kind": "auto",
    "label": "Trial run"
  },
  {
    "kind": "human",
    "label": "Review and enable"
  }
] as const;
