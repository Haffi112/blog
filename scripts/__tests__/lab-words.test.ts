import { readFileSync } from 'node:fs';
import { Tokenizer } from '@huggingface/tokenizers';
import { describe, expect, it } from 'vitest';
import { align, tidy } from '../../src/lab/words';

const tokenizer = new Tokenizer(
  JSON.parse(readFileSync('public/models/icelandic-modernbert-s/tokenizer.json', 'utf8')),
  {}
);
const pieces = (raw: string) => {
  const text = tidy(raw);
  const { tokens } = tokenizer.encode(text, { add_special_tokens: false });
  return { tokens, pieces: align(text, tokens) };
};

describe('align', () => {
  it.each([
    'Á Þorláksmessu borða margir skötu.',
    'Hún keypti sér lopapeysu árið 1998, „þá rauðu“!',
    '  Suður-Evrópa \n og   Æðey: 12,5% … ',
    'Ég elska 🐟 og I\'m fine'
  ])('covers every word of %s with its own tokens', (raw) => {
    const { tokens, pieces: ps } = pieces(raw);
    expect(ps.map((p) => p.text).join('')).toBe(tidy(raw));
    for (const p of ps.filter((x) => x.word)) {
      const own = tokens.slice(p.from, p.to).join('').replace(/^Ġ/, '');
      expect(own.length).toBe(new TextEncoder().encode(p.text).length);
    }
  });

  it('gives a rare compound several tokens and a common word one', () => {
    const [rare, , common] = pieces('Lopapeysan er').pieces;
    expect(rare.to - rare.from).toBeGreaterThan(1);
    expect(common.to - common.from).toBe(1);
  });
});
