// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {CodeEditor, type CodeEditorProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const defaultCode = `function greet(name: string): string {
  const message = \`Hello, \${name}!\`;
  console.log(message);
  return message;
}`;
const json = `{
  "name": "my-app",
  "version": "1.0.0",
  "settings": {
    "port": 3000,
    "debug": false
  }
}`;
const python = `def fibonacci(n: int) -> list[int]:
    """Generate Fibonacci sequence."""
    if n <= 0:
        return []
    fib = [0, 1]
    for i in range(2, n):
        fib.append(fib[-1] + fib[-2])
    return fib[:n]

result = fibonacci(10)
print(result)`;
const controls = {
  language: ['typescript', 'javascript', 'json', 'html', 'css', 'python', 'bash', 'php', 'hack', 'yaml', 'markdown', 'plaintext'],
  size: ['sm', 'md'],
} as const;

function editorStory(name: string, initial: Partial<CodeEditorProps> = {}): Fixture {
  const {value: initialValue = defaultCode, ...initialOptions} = initial;
  const props = {language: 'typescript', size: 'md', hasLineNumbers: true, isReadOnly: false, ...initialOptions};
  return story(name, attrs => {
    const value = ref(initialValue);
    return () => h(CodeEditor, {
      label: 'Code editor',
      ...props,
      ...attrs,
      value: value.value,
      onChange: (next: string) => { value.value = next; },
    });
  }, {
    props,
    argOptions: controls,
    fullscreenArgs: ['language', 'size', 'hasLineNumbers', 'isReadOnly'],
  });
}

export default [
  editorStory('Default'),
  editorStory('JSONEditor', {value: json, language: 'json'}),
  editorStory('PythonEditor', {value: python, language: 'python'}),
  editorStory('WithPlaceholder', {value: '', placeholder: 'Type your code here...'}),
  editorStory('ReadOnly', {isReadOnly: true}),
  editorStory('WithMaxHeight', {
    value: Array.from({length: 30}, (_, i) => `const line${i + 1} = ${i + 1};`).join('\n'),
    maxHeight: 200,
  }),
  editorStory('SmallSize', {size: 'sm'}),
] satisfies readonly Fixture[];
