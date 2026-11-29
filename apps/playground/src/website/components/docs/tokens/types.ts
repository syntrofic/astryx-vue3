/** 令牌表 props：theme 为 useTheme() 返回值（上游 TokenTableProps）。 */
export interface TokenTableProps {
  theme: {
    tokens: Record<string, string>;
    token: (name: string) => string;
    mode: 'light' | 'dark';
  };
}
