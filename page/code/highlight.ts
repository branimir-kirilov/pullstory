import type { LanguageRegistration, ThemedToken } from 'shiki/core';
import type { DiffLine } from '../../src/shared/types.ts';

export interface ColoredText {
  text: string;
  light?: string;
  dark?: string;
}

type LoadLanguage = () => Promise<{ default: LanguageRegistration[] }>;

const THEMES = {
  light: 'github-light-high-contrast',
  dark: 'github-dark-high-contrast',
} as const;

const typescript: LoadLanguage = () => import('shiki/langs/typescript.mjs');
const tsx: LoadLanguage = () => import('shiki/langs/tsx.mjs');
const yaml: LoadLanguage = () => import('shiki/langs/yaml.mjs');
const cpp: LoadLanguage = () => import('shiki/langs/cpp.mjs');
const shell: LoadLanguage = () => import('shiki/langs/shellscript.mjs');

const LANGUAGES: Record<string, [name: string, load: LoadLanguage]> = {
  ts: ['typescript', typescript],
  mts: ['typescript', typescript],
  cts: ['typescript', typescript],
  js: ['tsx', tsx],
  mjs: ['tsx', tsx],
  cjs: ['tsx', tsx],
  jsx: ['tsx', tsx],
  tsx: ['tsx', tsx],
  yml: ['yaml', yaml],
  yaml: ['yaml', yaml],
  c: ['cpp', cpp],
  h: ['cpp', cpp],
  cc: ['cpp', cpp],
  cpp: ['cpp', cpp],
  hpp: ['cpp', cpp],
  sh: ['shellscript', shell],
  bash: ['shellscript', shell],
  py: ['python', () => import('shiki/langs/python.mjs')],
  go: ['go', () => import('shiki/langs/go.mjs')],
  rs: ['rust', () => import('shiki/langs/rust.mjs')],
  java: ['java', () => import('shiki/langs/java.mjs')],
  kt: ['kotlin', () => import('shiki/langs/kotlin.mjs')],
  swift: ['swift', () => import('shiki/langs/swift.mjs')],
  cs: ['csharp', () => import('shiki/langs/csharp.mjs')],
  rb: ['ruby', () => import('shiki/langs/ruby.mjs')],
  php: ['php', () => import('shiki/langs/php.mjs')],
  sql: ['sql', () => import('shiki/langs/sql.mjs')],
  json: ['json', () => import('shiki/langs/json.mjs')],
  css: ['css', () => import('shiki/langs/css.mjs')],
  scss: ['scss', () => import('shiki/langs/scss.mjs')],
  html: ['html', () => import('shiki/langs/html.mjs')],
  vue: ['vue', () => import('shiki/langs/vue.mjs')],
  svelte: ['svelte', () => import('shiki/langs/svelte.mjs')],
};

async function startHighlighter() {
  const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] =
    await Promise.all([import('shiki/core'), import('shiki/engine/javascript')]);
  return createHighlighterCore({
    themes: [
      import('shiki/themes/github-light-high-contrast.mjs'),
      import('shiki/themes/github-dark-high-contrast.mjs'),
    ],
    langs: [],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
}

let highlighter: ReturnType<typeof startHighlighter> | undefined;

const colored = ({ content, variants }: Pick<ThemedToken, 'content'> & {
  variants: Record<string, { color?: string }>;
}): ColoredText => ({
  text: content,
  light: variants.light?.color,
  dark: variants.dark?.color,
});

export async function colorLines(
  file: string,
  lines: readonly DiffLine[],
): Promise<Map<DiffLine, ColoredText[]>> {
  const language = LANGUAGES[file.split('.').at(-1)?.toLowerCase() ?? ''];
  if (!language) return new Map();
  const [name, load] = language;
  highlighter ??= startHighlighter();
  const shiki = await highlighter;
  await shiki.loadLanguage(load());

  const colorSide = (hidden: DiffLine['kind']): [DiffLine, ColoredText[]][] => {
    const side = lines.filter(({ kind }) => kind !== hidden);
    const tokens = shiki.codeToTokensWithThemes(
      side.map(({ text }) => text).join('\n'),
      { lang: name, themes: THEMES },
    );
    return side.map((line, index) => [line, (tokens[index] ?? []).map(colored)]);
  };
  return new Map([...colorSide('added'), ...colorSide('removed')]);
}
