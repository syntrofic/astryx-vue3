// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
export function generateCode(lines: number): string {
  const parts: string[] = [
    "import {useState, useEffect, useCallback, useMemo, useRef} from 'react';",
    "import type {ReactNode, CSSProperties} from 'react';",
    '',
    '// Auto-generated stress test code',
    `// ${lines} lines of TypeScript`,
    '',
  ];

  for (let i = 0; i < lines - 6; i++) {
    const mod = i % 12;
    switch (mod) {
      case 0:
        parts.push(`interface Model${i} {`);
        break;
      case 1:
        parts.push(`  id: string;`);
        break;
      case 2:
        parts.push(`  value: number;`);
        break;
      case 3:
        parts.push(`}`);
        break;
      case 4:
        parts.push('');
        break;
      case 5:
        parts.push(
          `async function fetch${i}(url: string): Promise<Model${i - 5}> {`,
        );
        break;
      case 6:
        parts.push(`  const response = await fetch(url);`);
        break;
      case 7:
        parts.push(
          `  if (!response.ok) throw new Error("HTTP " + response.status);`,
        );
        break;
      case 8:
        parts.push(`  return response.json(); // line ${i}`);
        break;
      case 9:
        parts.push(`}`);
        break;
      case 10:
        parts.push('');
        break;
      case 11:
        parts.push(`// Section ${Math.floor(i / 12) + 1}`);
        break;
    }
  }
  return parts.join('\n');
}
