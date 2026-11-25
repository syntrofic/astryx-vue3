// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Storybook v0.7.17 (MIT).

import {defineComponent, h, ref, type VNode} from 'vue';
import {Button, CodeBlock, Dialog, DialogHeader, IconButton, Layout, LayoutContent, type CodeBlockProps} from '@syntrofic/core';
import {java} from '@syntrofic/core/CodeBlock/languages/java';
import {thrift} from '@syntrofic/core/CodeBlock/languages/thrift';
import type {Fixture} from './storyCatalog';

const tsExample = `import {useState, useEffect} from 'react';

interface User {
  id: string;
  name: string;
  email: string;
}

async function fetchUser(id: string): Promise<User> {
  const response = await fetch(\`/api/users/\${id}\`);
  if (!response.ok) {
    throw new Error(\`HTTP \${response.status}\`);
  }
  return response.json();
}

export function useUser(id: string) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetchUser(id).then(setUser);
  }, [id]);

  return user;
}`;

const terminalIcon = h("svg", {viewBox: "0 0 24 24", width: 16, height: 16, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true"}, [
      h("path", {d: "m7 11 2-2-2-2"}),
      h("path", {d: "M11 13h4"}),
      h("rect", {x: "3", y: "3", width: "18", height: "18", rx: "2"})
    ]);

const runAction = h(IconButton, {variant: "ghost", size: "sm", label: "Run in terminal", tooltip: "Run in terminal", icon: terminalIcon});

const options = {
  language: ['typescript', 'javascript', 'json', 'html', 'css', 'python', 'bash', 'php', 'hack', 'yaml', 'markdown', 'plaintext'],
  size: ['sm', 'md'], container: ['card', 'section'],
} as const;
function sample(name: string, args: CodeBlockProps): Fixture {
  return {
    name,
    view: CodeBlock,
    props: {
      language: 'plaintext', size: 'md', width: 'fit-content', container: 'card',
      hasLanguageLabel: true, hasLineNumbers: false, startLineNumber: 1, isDiff: false,
      hasCopyButton: true, isWrapped: false, isCollapsible: false, collapsibleThreshold: 10, ...args,
    },
    argOptions: options,
    fullscreenArgs: ['code', 'title', 'width', 'maxHeight', 'hasLanguageLabel', 'hasLineNumbers', 'startLineNumber',
      'isDiff', 'hasCopyButton', 'isWrapped', 'isCollapsible', 'collapsibleThreshold'],
  };
}
function composition(name: string, render: () => VNode): Fixture {
  return {name, view: defineComponent({name, setup: () => render})};
}
const CopyInADialog = defineComponent({
  setup() {
    const open = ref(false);
    const setOpen = (value: boolean) => {open.value = value;};
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
      h(CodeBlock, {code: 'npm install outside', language: 'bash'}),
      h(Button, {label: 'Open dialog', onClick: () => setOpen(true)}),
      h(Dialog, {isOpen: open.value, onOpenChange: setOpen}, {default: () => h(Layout, null, {
        header: () => h(DialogHeader, {title: 'Install', onOpenChange: setOpen}),
        content: () => h(LayoutContent, null, {default: () => h(CodeBlock, {code: 'npm install inside', language: 'bash'})}),
      })}),
    ]);
  },
});

const stories: readonly Fixture[] = [
  sample('Default', {code: tsExample,
    language: 'typescript',
    title: 'useUser.ts',
    hasLineNumbers: true,
    hasCopyButton: true}),
  sample('WithHighlightedLines', {code: tsExample,
    language: 'typescript',
    title: 'useUser.ts',
    hasLineNumbers: true,
    highlightLines: [9, 10, 11, 12, 13]}),
  sample('Diff', {language: 'tsx',
    isDiff: true,
    title: 'Button.tsx',
    hasLineNumbers: true,
    code: `@@ -12,7 +12,7 @@ export function Button({children, ...props}: ButtonProps) {
   return (
     <button
-      className="astryx-button"
+      className="astryx-button astryx-button-primary"
       type="button"
       {...props}>
       {children}`}),
  sample('DiffLongLines', {language: 'tsx',
    isDiff: true,
    hasLineNumbers: true,
    isWrapped: false,
    code: `@@ -1,3 +1,3 @@
 export function Button({children, ...props}: ButtonProps) {
-  return <button className="astryx-button" type="button" aria-label="A deliberately long accessible label that pushes this changed line well past the width of a phone-sized viewport" {...props}>{children}</button>;
+  return <button className="astryx-button astryx-button-primary" type="button" aria-label="A deliberately long accessible label that pushes this changed line well past the width of a phone-sized viewport" {...props}>{children}</button>;
 }`}),
  sample('OverflowStop', {language: 'tsx',
    code: 'const fits = true;'}),
  sample('CopyClearance', {code: 'pnpm --filter @astryxdesign/core exec vitest run src/CodeBlock --reporter=verbose --coverage\nexit 0',
    width: '360px'}),
  sample('EndContent', {code: 'npm install @astryxdesign/core',
    language: 'bash',
    endContent: runAction,
    width: '360px'}),
  sample('EndContentHeaderless', {code: 'pnpm --filter @astryxdesign/core exec vitest run src/CodeBlock --reporter=verbose --coverage\nexit 0',
    language: 'bash',
    hasLanguageLabel: false,
    endContent: runAction,
    width: '360px'}),
  sample('EndContentTall', {code: 'npm install @astryxdesign/core',
    language: 'bash',
    hasLanguageLabel: false,
    endContent: h(IconButton, {label: "Run in terminal", variant: "ghost", icon: terminalIcon}),
    width: '360px'}),
  composition('BuiltInLanguages', () => h("div", {style: {display: 'grid', gap: '16px', maxWidth: '520px'}}, [
      h(CodeBlock, {language: "cpp", code: '#include <vector>\n// Sum a vector\nint sum(const std::vector<int>& v) {\n  int total = 0;\n  for (int x : v) total += x;\n  return total;\n}'}),
      h(CodeBlock, {language: "rust", code: '// Parse a port\nfn port(s: &str) -> Result<u16, String> {\n    s.parse::<u16>().map_err(|e| e.to_string())\n}'}),
      h(CodeBlock, {language: "sql", code: "-- Active users this week\nSELECT id, name FROM users\nWHERE last_seen > NOW() - INTERVAL '7 days'\nORDER BY name;"})
    ])),
  composition('LanguageModules', () => h("div", {style: {display: 'grid', gap: '16px', maxWidth: '520px'}}, [
      h(CodeBlock, {language: thrift, code: '# A user record\nstruct User {\n  1: required i64 id;\n  2: optional string name;\n}'}),
      h(CodeBlock, {language: java, code: '// Greet a user\npublic final class Greeter {\n  String greet(String name) { return "hello, " + name; }\n}'})
    ])),
  sample('JSON', {code: `{
  "name": "@astryxdesign/core",
  "version": "0.0.5",
  "dependencies": {
    "@stylexjs/stylex": "^0.17.5",
    "react": "^19.0.0"
  },
  "scripts": {
    "build": "tsup",
    "test": "vitest"
  }
}`,
    language: 'json',
    title: 'package.json',
    hasLineNumbers: true}),
  sample('Python', {code: `#!/usr/bin/env python3
"""Data processing pipeline."""

from dataclasses import dataclass
from typing import List, Optional

@dataclass
class Config:
    input_path: str
    output_path: str
    batch_size: int = 100

def process(config: Config) -> None:
    """Process data according to config."""
    print(f"Processing {config.input_path}")
    # TODO: implement pipeline
    pass

if __name__ == "__main__":
    cfg = Config("input.csv", "output.csv")
    process(cfg)`,
    language: 'python',
    title: 'pipeline.py',
    hasLineNumbers: true,
    highlightLines: [7, 8, 9, 10, 11]}),
  sample('HTML', {code: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Hello World</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <main id="app">
      <h1>Hello, World!</h1>
      <p class="subtitle">Welcome to Astryx.</p>
    </main>
    <script src="app.js"></script>
  </body>
</html>`,
    language: 'html',
    title: 'index.html',
    hasLineNumbers: true}),
  sample('CSS', {code: `:root {
  --color-primary: #0064E0;
  --radius: 8px;
}

.button {
  display: inline-flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: var(--radius);
  background-color: var(--color-primary);
  color: white;
  font-weight: 600;
  transition: opacity 0.15s ease;
}

.button:hover {
  opacity: 0.9;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-primary: #2694FE;
  }
}`,
    language: 'css',
    title: 'button.css',
    hasLineNumbers: true}),
  sample('Bash', {code: `#!/bin/bash
# Deploy script for production

set -euo pipefail

DEPLOY_DIR="/opt/app"
VERSION=$(git describe --tags --always)

echo "Deploying version $VERSION..."

if [ ! -d "$DEPLOY_DIR" ]; then
  mkdir -p "$DEPLOY_DIR"
fi

pnpm build
cp -r dist/* "$DEPLOY_DIR/"

echo "Deploy complete: $VERSION"`,
    language: 'bash',
    title: 'deploy.sh',
    hasLineNumbers: true}),
  sample('SingleLine', {code: 'npm install @astryxdesign/core',
    language: 'bash',
    hasCopyButton: true}),
  sample('Wrapped', {code: `// This is a very long line that demonstrates the word wrapping behavior of the code block component when isWrapped is set to true, which causes long lines to wrap instead of scrolling horizontally
const result = someVeryLongFunctionName(parameterOne, parameterTwo, parameterThree, parameterFour, parameterFive);`,
    language: 'typescript',
    isWrapped: true,
    hasLineNumbers: true}),
  sample('WithMaxHeight', {code: Array.from(
      {length: 50},
      (_, i) => `const line${i + 1} = ${i + 1};`,
    ).join('\n'),
    language: 'typescript',
    title: 'many-lines.ts',
    hasLineNumbers: true,
    maxHeight: 200}),
  sample('SmallSize', {code: tsExample,
    language: 'typescript',
    title: 'useUser.ts',
    hasLineNumbers: true,
    size: 'sm'}),
  sample('NoHeader', {code: `const greeting = "Hello, world!";
console.log(greeting);`,
    language: 'typescript',
    hasLanguageLabel: false,
    hasCopyButton: true}),
  sample('Plaintext', {code: `This is plain text without any syntax highlighting.
It preserves whitespace and line breaks.

  Indentation is maintained.
    Nested indentation too.`,
    language: 'plaintext',
    title: 'notes.txt',
    hasLineNumbers: true}),
  sample('FullWidth', {code: tsExample,
    language: 'typescript',
    title: 'useUser.ts',
    width: '100%'}),
  sample('ContainerSection', {code: tsExample,
    language: 'typescript',
    title: 'useUser.ts',
    width: '100%',
    container: 'section'}),
  sample('Collapsible', {code: tsExample,
    language: 'typescript',
    title: 'useUser.ts',
    hasLineNumbers: true,
    isCollapsible: true}),
  sample('Excerpt', {code: `  const response = await fetch(\`/api/users/\${id}\`);
  if (!response.ok) {
    throw new Error(\`HTTP \${response.status}\`);
  }
  return response.json();`,
    language: 'typescript',
    title: 'useUser.ts — lines 40–44',
    hasLineNumbers: true,
    startLineNumber: 40,
    highlightLines: [42]}),
  {name: 'CopyInADialog', title: 'Copy in a dialog', view: CopyInADialog},
];

export default stories;
