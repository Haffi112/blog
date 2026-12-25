/**
 * Lining up words with the tokens of the Lab's language model.
 *
 * The tokenizer is byte-level: it puts a space in front of the text, and each
 * character of a token string stands for exactly one UTF-8 byte. So a token's
 * place in the text is found by counting bytes, which keeps þ, æ and ö (two
 * bytes each) right.
 */
export interface Piece {
  text: string;
  /** Letters only: digits and punctuation are shown but not scored. */
  word: boolean;
  /** Token range [from, to) of a word; [0, 0] for anything else. */
  from: number;
  to: number;
}

export const tidy = (text: string) => text.normalize('NFC').replace(/\s+/g, ' ').trim();

const bytes = (s: string) => new TextEncoder().encode(s).length;

/** `text` must be tidied; `tokens` are its token strings without [CLS] and [SEP]. */
export function align(text: string, tokens: string[]): Piece[] {
  const ends: number[] = [];
  let sum = 0;
  for (const t of tokens) ends.push((sum += t.length));
  if (sum !== bytes(text) + 1) throw new Error('tokens do not cover the text');

  let at = 1; // the space the tokenizer puts in front
  return (text.match(/\p{L}+|[^\p{L}]+/gu) ?? []).map((part) => {
    const start = at;
    at += bytes(part);
    if (!/^\p{L}/u.test(part)) return { text: part, word: false, from: 0, to: 0 };
    const from = ends.findIndex((e) => e > start);
    const last = ends.findIndex((e) => e >= at);
    return { text: part, word: true, from, to: last + 1 };
  });
}
