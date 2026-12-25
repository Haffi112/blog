/**
 * "Fill the gap" on the Lab page. The models' answers are in the HTML from
 * the start (src/data/lab-examples.json); this hides them until the reader
 * has filled the gap, then puts the reader's word beside them. Nothing is
 * scored: many words can fit, and the hidden one is only the one the
 * sentence was written with. Without JavaScript everything is shown.
 */
const root = document.querySelector<HTMLElement>('[data-game]');
if (root) {
  const plain = (s: string) => s.normalize('NFC').toLocaleLowerCase('is').replace(/[^\p{L}]/gu, '');

  for (const round of root.querySelectorAll<HTMLFormElement>('form[data-round]')) {
    const input = round.querySelector('input')!;
    round.addEventListener('submit', (e) => {
      e.preventDefault();
      if ('open' in round.dataset) return;
      const word = plain(input.value);
      if (word) {
        const original = round.dataset.answer!;
        const listed = [...round.querySelectorAll<HTMLElement>('[data-word]')].filter((el) => plain(el.dataset.word!) === word);
        for (const el of listed) el.dataset.yours = '';
        const text = word === plain(original) ? root.dataset.same! : root.dataset.other!;
        round.querySelector<HTMLElement>('[data-verdict]')!.textContent = text
          .replace('{you}', () => input.value.trim())
          .replace('{original}', () => original);
      }
      round.dataset.open = '';
      input.readOnly = true;
      round.querySelector<HTMLElement>('[data-ask]')!.hidden = true;
      round.querySelector<HTMLElement>('[data-answers]')!.focus({ preventScroll: true });
    });
  }
}
export {};
