/**
 * The co-author network on the Lab page. The picture is drawn at build
 * time; this lights it up. Picking a person starts an idea with everyone on
 * their latest paper, and changing a setting runs the same start again.
 */
import { cascade, groups, neighbours, type Paper } from './cascade';

const root = document.querySelector<HTMLElement>('[data-net]');
if (root) start(root);

function start(root: HTMLElement) {
  const $ = <T extends Element>(name: string) => root.querySelector<T>(`[data-net-${name}]`)!;
  const t = JSON.parse(root.dataset.strings!) as Record<string, string>;
  const { names, papers } = JSON.parse($('data').textContent!) as { names: string[]; papers: Paper[] };
  const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
  const svg = $<SVGSVGElement>('svg');
  const dots = [...svg.querySelectorAll<SVGCircleElement>('[data-i]')].sort((a, b) => +a.dataset.i! - +b.dataset.i!);
  const at = dots.map((d) => [d.cx.baseVal.value, d.cy.baseVal.value]);
  const lit = $<SVGPathElement>('lit');
  const label = $<SVGTextElement>('label');
  const pick = $<HTMLSelectElement>('pick');
  const year = $<HTMLInputElement>('year');
  const me = $<HTMLInputElement>('me');
  const status = $<HTMLElement>('status');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const since = names.map((_, i) => Math.min(...papers.filter((p) => p.people.includes(i)).map((p) => p.year)));
  let chosen = -1;
  let timer = 0;

  const threshold = () => Number(root.querySelector<HTMLInputElement>('[name="net-need"]:checked')!.value);
  const present = (i: number) => since[i] <= +year.value && (me.checked || i !== 0);

  function run() {
    clearTimeout(timer);
    const upTo = +year.value;
    $('year-out').textContent = String(upTo);
    dots.forEach((d, i) => {
      d.classList.remove('is-lit', 'is-seed');
      d.classList.toggle('is-away', !present(i));
    });
    for (const p of svg.querySelectorAll<SVGPathElement>('[data-since]'))
      p.classList.toggle('is-away', +p.dataset.since! > upTo || ('mine' in p.dataset && !me.checked));
    for (const x of svg.querySelectorAll<SVGTextElement>('[data-name]')) x.classList.toggle('is-away', !present(+x.dataset.name!));
    lit.setAttribute('d', '');

    const near = neighbours(papers, names.length, upTo, me.checked);
    const here = names.flatMap((_, i) => (present(i) ? [i] : []));
    if (chosen >= 0 && !present(chosen)) choose(-1);
    if (chosen < 0) {
      const g = groups(near, here);
      status.textContent = fill(g === 1 ? t.whole : t.split, { n: here.length, g, year: upTo });
      return;
    }
    // Their latest paper with someone besides me, or failing that any paper.
    const own = papers.filter((p) => p.year <= upTo && p.people.includes(chosen));
    const paper = own.filter((p) => p.people.length > 1).at(-1) ?? own.at(-1)!;
    const seeds = paper.people.filter(present);
    const rounds = cascade(near, seeds, threshold());
    const reached = new Set<number>();
    const show = (k: number) => {
      let d = '';
      for (const i of rounds[k]) {
        for (const o of near[i]) if (reached.has(o)) d += `M${at[o]}L${at[i]}`;
        reached.add(i);
        dots[i].classList.add(k ? 'is-lit' : 'is-seed');
      }
      lit.setAttribute('d', (lit.getAttribute('d') ?? '') + d);
      if (k + 1 < rounds.length) {
        if (calm.matches) show(k + 1);
        else timer = window.setTimeout(() => show(k + 1), 650);
        return;
      }
      status.textContent = fill(rounds.length === 1 ? t.stuck : rounds.length === 2 ? t.one : t.many, {
        title: paper.title,
        year: paper.year,
        s: seeds.length,
        k: reached.size,
        n: here.length,
        r: rounds.length - 1
      });
    };
    status.textContent = '';
    show(0);
  }

  function choose(i: number) {
    chosen = i;
    pick.value = i < 0 ? '' : String(i);
  }

  /** The person nearest the pointer: the dots are too small to aim at on a phone. */
  function nearest(e: PointerEvent | MouseEvent) {
    const box = svg.getBoundingClientRect();
    const scale = svg.viewBox.baseVal.width / box.width;
    const x = (e.clientX - box.left) * scale;
    const y = (e.clientY - box.top) * scale;
    let best = -1;
    let least = Math.max(18, 22 * scale);
    at.forEach(([px, py], i) => {
      const d = Math.hypot(px - x, py - y);
      if (d < least && present(i)) [best, least] = [i, d];
    });
    return best;
  }
  function name(i: number) {
    label.textContent = i < 0 ? '' : names[i];
    svg.classList.toggle('is-naming', i >= 0);
    if (i < 0) return;
    const [x, y] = at[i];
    const w = svg.viewBox.baseVal.width;
    label.setAttribute('x', String(x));
    label.setAttribute('y', String(y < 40 ? y + 26 : y - 12));
    label.setAttribute('text-anchor', x < w * 0.25 ? 'start' : x > w * 0.75 ? 'end' : 'middle');
  }

  svg.addEventListener('pointermove', (e) => name(nearest(e)));
  svg.addEventListener('pointerleave', () => name(-1));
  svg.addEventListener('click', (e) => {
    const i = nearest(e);
    name(i);
    if (i < 0) return;
    choose(i);
    run();
  });
  pick.addEventListener('change', () => {
    choose(pick.value === '' ? -1 : +pick.value);
    name(chosen);
    run();
  });
  root.querySelectorAll('input').forEach((el) => el.addEventListener('input', run));
  run();
}
