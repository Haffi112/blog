/**
 * "Your own sentence" on the Lab page: loads the model when asked, shades
 * each word by how surprising the model finds it, and shows what it would
 * have written instead. The model itself runs in worker.ts.
 */
import type { Reply, Request } from './worker';

const root = document.querySelector<HTMLElement>('[data-live]');
if (root) start(root);

function start(root: HTMLElement) {
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-live-${name}]`)!;
  const intro = $('intro');
  const loadButton = $<HTMLButtonElement>('load');
  const bar = $<HTMLProgressElement>('bar');
  const status = $('status');
  const work = $('work');
  const input = $<HTMLTextAreaElement>('input');
  const readButton = $<HTMLButtonElement>('read');
  const sentence = $('sentence');
  const panel = $('panel');
  const heading = $('heading');
  const list = $('list');
  const t = root.dataset as Record<string, string>;
  const total = Number(t.bytes);

  let worker: Worker | undefined;
  let run = 0;
  let text = '';
  let chosen = -1;
  let spans: HTMLElement[] = [];
  const send = (r: Request) => worker?.postMessage(r);

  const fail = () => {
    worker?.terminate();
    worker = undefined;
    status.textContent = t.msgFailed;
    bar.hidden = true;
    work.hidden = true;
    intro.hidden = false;
    loadButton.disabled = false;
  };

  loadButton.addEventListener('click', () => {
    if (!('DecompressionStream' in window) || !('WebAssembly' in window)) {
      status.textContent = t.msgUnsupported;
      return;
    }
    loadButton.disabled = true;
    bar.hidden = false;
    bar.value = 0;
    status.textContent = t.msgLoading;
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', (e: MessageEvent<Reply>) => receive(e.data));
    worker.addEventListener('error', fail);
    send({ type: 'load' });
  });

  const read = () => {
    const value = input.value.trim();
    if (!value) return;
    text = value;
    run++;
    chosen = -1;
    panel.hidden = true;
    status.textContent = t.msgReading;
    sentence.setAttribute('aria-busy', 'true');
    send({ type: 'read', run, text });
  };
  readButton.addEventListener('click', read);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      read();
    }
  });
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-live-example]')) {
    b.addEventListener('click', () => {
      input.value = b.textContent!.trim();
      read();
    });
  }

  function choose(piece: number) {
    chosen = piece;
    status.textContent = '';
    spans.forEach((s, i) => s.hasAttribute('aria-pressed') && s.setAttribute('aria-pressed', String(i === piece)));
    send({ type: 'guess', run, text, piece });
  }

  function receive(r: Reply) {
    if (r.type === 'progress') {
      bar.value = Math.min(1, r.loaded / total);
      return;
    }
    if (r.type === 'ready') {
      intro.hidden = true;
      work.hidden = false;
      read();
      input.focus({ preventScroll: true });
      return;
    }
    if (r.type === 'error') {
      // Without a run number it was the download that failed.
      if (r.run === undefined) fail();
      else if (r.run === run) {
        status.textContent = t.msgError;
        sentence.removeAttribute('aria-busy');
      }
      return;
    }
    if (r.run !== run) return;
    if (r.type === 'pieces') {
      spans = r.pieces.map((p, i) => {
        const el = document.createElement(p.word ? 'button' : 'span');
        el.textContent = p.text;
        if (el instanceof HTMLButtonElement) {
          el.type = 'button';
          el.className = 'live-word';
          el.setAttribute('aria-pressed', 'false');
          el.addEventListener('click', () => choose(i));
        }
        return el;
      });
      sentence.replaceChildren(...spans);
    } else if (r.type === 'surprise') {
      const el = spans[r.piece];
      // 16 bits is one chance in 65,000; anything past it is equally dark.
      el.style.setProperty('--surprise', Math.min(1, r.bits / 16).toFixed(3));
      el.title = t.msgBits.replace('{n}', String(Math.round(r.bits)));
    } else if (r.type === 'done') {
      status.textContent = t.msgPick;
      sentence.removeAttribute('aria-busy');
    } else if (r.type === 'guesses' && r.piece === chosen) {
      const original = spans[r.piece].textContent!;
      heading.textContent = t.msgInstead.replace('{word}', original);
      const best = r.guesses[0].p;
      list.replaceChildren(
        ...r.guesses.map((g) => {
          const li = document.createElement('li');
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'live-guess';
          b.style.setProperty('--share', (g.p / best).toFixed(3));
          const word = document.createElement('span');
          word.lang = 'is';
          word.textContent = g.word;
          const pct = document.createElement('span');
          pct.className = 'meta';
          pct.textContent = g.p < 0.01 ? '<1%' : `${Math.round(g.p * 100)}%`;
          b.append(word, pct);
          b.title = t.msgSwap;
          b.addEventListener('click', () => {
            input.value = spans.map((s, i) => (i === r.piece ? g.word : s.textContent)).join('');
            read();
          });
          li.append(b);
          return li;
        })
      );
      panel.hidden = false;
    }
  }
}
