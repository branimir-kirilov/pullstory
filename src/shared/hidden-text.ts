const EMOJI_JOINER = /(?<=[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F])\u200D/u;
const HIDDEN = /[\p{Cc}\p{Cf}\u2028\u2029\u{E0100}-\u{E01EF}]/u;
const FOUND = new RegExp(`(${EMOJI_JOINER.source})|${HIDDEN.source}`, 'gu');
const VISIBLE = ['\n', '\t'];

const nameOf = (character: string): string =>
  `[U+${(character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}]`;

const replaceHidden = (text: string, change: (character: string) => string): string =>
  text.replace(FOUND, (character, joiner?: string) =>
    joiner || VISIBLE.includes(character) ? character : change(character),
  );

export const markHidden = (text: string): string => replaceHidden(text, nameOf);

export const dropHidden = (text: string): string => replaceHidden(text, () => '');
