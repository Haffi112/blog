/**
 * "Fill the gap" on the Lab page. The models' answers are in the HTML from
 * the start (src/data/lab-examples.json); this hides them until the reader
 * has guessed, and keeps score. Without JavaScript everything is shown.
 */
const root = document.querySelector<HTMLElement>('[data-game]');
if (root) {
  const board = root.querySelector<HTMLElement>('[data-score]')!;
  const plain = (s: string) => s.normalize('NFC').toLocaleLowerCase('is').replace(/[^\p{L}]/gu, '');
  let played = 0;
  let you = 0;
  const models = [0, 0, 0];

  for (const round of root.querySelectorAll<HTMLFormElement>('form[data-round]')) {
    const input = round.querySelector('input')!;
    const verdict = round.querySelector<HTMLElement>('[data-verdict]')!;
    round.addEventListener('submit', (e) => {
      e.preventDefault();
      if ('open' in round.dataset) return;
      const guess = plain(input.value);
      const right = guess === plain(round.dataset.answer!);
      if (guess) {
        played++;
        if (right) you++;
        round.dataset.round!.split(',').forEach((rank, i) => rank === '1' && models[i]++);
        board.textContent = root.dataset
          .score!.replace('{you}', String(you))
          .replace('{n}', String(played))
          .replace(/\{m(\d)\}/g, (_, i) => String(models[i]));
        board.hidden = false;
        verdict.textContent = right ? root.dataset.right! : root.dataset.wrong!;
      }
      round.dataset.open = '';
      input.readOnly = true;
      round.querySelector<HTMLElement>('[data-ask]')!.hidden = true;
      round.querySelector<HTMLElement>('[data-answers]')!.focus({ preventScroll: true });
    });
  }
}
export {};
