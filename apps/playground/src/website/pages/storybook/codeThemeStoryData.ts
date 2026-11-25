// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  allSyntaxPresets, catppuccinLatte, catppuccinMocha, defineSyntaxTheme, dracula, githubDark,
  githubLight, monokai, nord, oneDarkPro, oneLight, solarizedLight, tokyoNight, tokyoNightLight,
} from '@syntrofic/core/theme/syntax';

export {allSyntaxPresets};

export const individualThemes = [
  ['OneDarkPro', oneDarkPro],
  ['Dracula', dracula],
  ['Monokai', monokai],
  ['Nord', nord],
  ['TokyoNight', tokyoNight],
  ['CatppuccinMocha', catppuccinMocha],
  ['GitHubLight', githubLight],
  ['GitHubDark', githubDark],
  ['SolarizedLight', solarizedLight],
  ['OneLight', oneLight],
  ['CatppuccinLatte', catppuccinLatte],
  ['TokyoNightLight', tokyoNightLight],
] as const;

export const sampleCode = [
  "import {useState, useEffect} from 'react';",
  '',
  'interface User {',
  '  id: string;',
  '  name: string;',
  '  roles: string[];',
  '}',
  '',
  'const API_URL = "https://api.example.com";',
  'const MAX_RETRIES = 3;',
  '',
  '// Fetch user data with retry logic',
  'async function fetchUser(id: string): Promise<User> {',
  '  const response = await fetch(`${API_URL}/users/${id}`);',
  '  if (!response.ok) {',
  '    throw new Error(`HTTP ${response.status}`);',
  '  }',
  '  return response.json();',
  '}',
  '',
  'export function UserCard({id}: {id: string}) {',
  '  const [user, setUser] = useState<User | null>(null);',
  '',
  '  useEffect(() => {',
  '    fetchUser(id).then(setUser);',
  '  }, [id]);',
  '',
  '  if (!user) return <div>Loading...</div>;',
  '',
  '  return (',
  '    <div className="card">',
  '      <h2>{user.name}</h2>',
  '      <span>{user.roles.length} roles</span>',
  '    </div>',
  '  );',
  '}',
].join('\n');

export const shortCode = [
  'const greet = (name: string) => {',
  '  // Say hello',
  '  return `Hello, ${name}!`;',
  '};',
  '',
  'const result = greet("World");',
  'console.log(result); // Hello, World!',
].join('\n');

export const cyberpunk = defineSyntaxTheme({
  name: 'cyberpunk',
  tokens: {
    keyword: '#ff2a6d',
    string: '#05d9e8',
    comment: '#4a5568',
    number: '#d1f7ff',
    function: '#ff6ac1',
    type: '#7efff5',
    variable: '#e2e8f0',
    operator: '#ff9e64',
    constant: '#d1f7ff',
    tag: '#ff2a6d',
    attribute: '#7efff5',
    property: '#05d9e8',
    punctuation: '#718096',
    background: '#0d0221',
  },
});

