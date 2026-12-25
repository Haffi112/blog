/**
 * The co-author network, read from the publication list at build time.
 *
 * Bibliographies spell one person many ways ("Ingimarsdottir, IJ",
 * "Ingimarsdóttir, Inga Jóna"). Names are compared without accents, and a
 * short form joins a longer one only when it fits exactly one person.
 * Spellings no rule can catch are listed in ALIASES.
 */
import type { Author } from '~/data/publications.schema';
import { isYou } from './format-authors';

export interface Person {
  name: string;
  me: boolean;
  /** Indices into the papers, oldest first. */
  papers: number[];
  /** Year of the first shared paper. */
  since: number;
}
export interface Network {
  people: Person[];
  /** Pairs of people with the year of their first shared paper. */
  links: [a: number, b: number, since: number][];
  papers: { id: string; title: string; year: number; people: number[] }[];
}

export const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/ð/g, 'd')
    .replace(/þ/g, 'th')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f.]/g, '');

/** "Last, First" as printed in the .bib file → the same person's fuller form. */
const ALIASES: Record<string, Author> = {
  'Kahn, Abuzar': { last: 'Khan', first: 'Abuzar' },
  'Gauy, Marcelo M': { last: 'Matheus Gauy', first: 'Marcelo' },
  'Gauy, Marcelo Matheus': { last: 'Matheus Gauy', first: 'Marcelo' },
  'Goldfeder, S': { last: 'Goldfeder Gracia', first: 'Sydney Stephanie' },
  'Goldfeder, Sidney': { last: 'Goldfeder Gracia', first: 'Sydney Stephanie' },
  'Gracia, Sydney Stephanie Goldfeder': { last: 'Goldfeder Gracia', first: 'Sydney Stephanie' },
  'Saldarriaga, CI': { last: 'Saldarriaga Giraldo', first: 'Clara Ines' },
  'Saldarriaga, Clara': { last: 'Saldarriaga Giraldo', first: 'Clara Ines' },
  'Giraldo, Clara Ines Saldarriaga': { last: 'Saldarriaga Giraldo', first: 'Clara Ines' },
  'Ines, Clara': { last: 'Saldarriaga Giraldo', first: 'Clara Ines' },
  'Palacio, MI': { last: 'Palacio Mejia', first: 'Maria Isabel' },
  'Mejia, Maria Isabel Palacio': { last: 'Palacio Mejia', first: 'Maria Isabel' },
  'Nielsen, Dan Saattrup': { last: 'Smart', first: 'Dan Saattrup' },
  'Juto, Garðar Ingvarsson': { last: 'Ingvarsson Juto', first: 'Garðar' }
};

/** "DA" → d, a; "Inga J" → inga, j. */
const given = (first: string) =>
  first
    .split(/[\s-]+/)
    .filter(Boolean)
    .flatMap((p) => (/^\p{Lu}{2,4}$/u.test(p) ? [...p] : [p]))
    .map(plain);

/** Could these given names belong to one person? Initials match full names. */
export function sameGiven(a: string[], b: string[]): boolean {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] === b[i]) continue;
    if (!(a[i].length === 1 && b[i].startsWith(a[i])) && !(b[i].length === 1 && a[i].startsWith(b[i]))) return false;
  }
  return n > 0;
}

const letters = (g: string[]) => g.join('').length;
const accents = (s: string) => [...s].filter((c) => plain(c) !== c.toLowerCase()).length;

export function buildNetwork(
  pubs: { id: string; title: string; year: number; authors: Author[] }[]
): Network {
  const sorted = [...pubs].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
  const resolve = (a: Author) => ALIASES[`${a.last}, ${a.first}`] ?? a;
  const skip = (a: Author) => a.last === 'others' || !a.first.trim();

  // Fullest names first, so every short form meets the people it may fit.
  const spellings = new Map<string, Author>();
  for (const p of sorted)
    for (const a of p.authors.map(resolve))
      if (!skip(a) && !isYou(a)) spellings.set(`${a.last}, ${a.first}`, a);
  const groups: { last: string; given: string[]; names: Author[] }[] = [];
  const groupOf = new Map<string, number>();
  for (const [key, a] of [...spellings].sort(
    ([ka, a], [kb, b]) => letters(given(b.first)) - letters(given(a.first)) || ka.localeCompare(kb)
  )) {
    const g = given(a.first);
    const last = plain(a.last);
    const fits = groups.flatMap((x, i) => (x.last === last && sameGiven(x.given, g) ? [i] : []));
    if (fits.length === 1) {
      groups[fits[0]].names.push(a);
      groupOf.set(key, fits[0]);
    } else {
      groupOf.set(key, groups.push({ last, given: g, names: [a] }) - 1);
    }
  }

  const people: Person[] = [
    { name: 'Hafsteinn Einarsson', me: true, papers: [], since: sorted[0]?.year ?? 0 },
    ...groups.map(({ names }) => {
      // The fullest spelling, and among equals the one with its accents.
      const best = [...names].sort(
        (a, b) => letters(given(b.first)) - letters(given(a.first)) || accents(b.first + b.last) - accents(a.first + a.last)
      )[0];
      return { name: `${best.first} ${best.last}`, me: false, papers: [] as number[], since: 0 };
    })
  ];
  const first = new Map<string, number>();
  const papers = sorted.map((p, i) => {
    // The owner is on every paper, also where the .bib entry stops at "and others".
    const team = new Set([0]);
    for (const a of p.authors.map(resolve))
      if (!skip(a) && !isYou(a)) team.add(groupOf.get(`${a.last}, ${a.first}`)! + 1);
    const ids = [...team].sort((x, y) => x - y);
    for (const x of ids) {
      people[x].papers.push(i);
      people[x].since ||= p.year;
      for (const y of ids) if (x < y && !first.has(`${x},${y}`)) first.set(`${x},${y}`, p.year);
    }
    return { id: p.id, title: p.title, year: p.year, people: ids };
  });
  const links = [...first].map(([k, since]) => {
    const [a, b] = k.split(',').map(Number);
    return [a, b, since] as [number, number, number];
  });
  return { people, links, papers };
}

/**
 * Positions for drawing, in a width × height box with the owner near the
 * middle. Springs run between co-authors only: the owner is tied to
 * everyone, which would pull the groups into one ball. Nothing is random,
 * so the picture only changes when the publications do.
 */
export function layout(net: Network, width: number, height: number): [x: number, y: number][] {
  const n = net.people.length;
  const cx = width / 2;
  const cy = height / 2;
  // Start on a sunflower spiral in order of appearance, so teams begin close.
  const pos = net.people.map((_, i) => {
    const r = Math.sqrt(i / n) * cy * 0.9;
    return [cx + r * Math.cos(i * 2.399963), cy + r * Math.sin(i * 2.399963)] as [number, number];
  });
  const ties = net.links.filter(([a]) => a !== 0);
  const degree = new Array(n).fill(0);
  for (const [a, b] of ties) degree[a]++, degree[b]++;
  const STEPS = 700;
  for (let s = 0; s < STEPS; s++) {
    // A pull to the middle, a push between people who are near each other…
    const force = pos.map(([x, y]) => [(cx - x) * 0.012, (cy - y) * 0.012]);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const dx = pos[i][0] - pos[j][0] || 0.01;
        const dy = pos[i][1] - pos[j][1] || 0.01;
        const d2 = Math.max(9, dx * dx + dy * dy);
        if (d2 > 160 * 160) continue;
        const f = (i === 0 ? 90 : 26) / d2;
        force[i][0] += dx * f;
        force[i][1] += dy * f;
        force[j][0] -= dx * f;
        force[j][1] -= dy * f;
      }
    // …and a spring along every tie, softer for people with many.
    for (const [a, b] of ties) {
      const dx = pos[b][0] - pos[a][0];
      const dy = pos[b][1] - pos[a][1];
      const d = Math.hypot(dx, dy) || 1;
      const k = ((d - 26) / d) * (0.9 / Math.max(degree[a], degree[b]));
      force[a][0] += dx * k;
      force[a][1] += dy * k;
      force[b][0] -= dx * k;
      force[b][1] -= dy * k;
    }
    const most = 12 * (1 - s / STEPS) + 0.1;
    for (let i = 1; i < n; i++) {
      const len = Math.hypot(force[i][0], force[i][1]) || 1;
      const go = Math.min(len, most) / len;
      pos[i][0] += force[i][0] * go;
      pos[i][1] += force[i][1] * go;
    }
  }
  // Stretch the result to fill the box, with a margin for dots and names.
  const fit = (axis: 0 | 1, size: number, margin: number) => {
    const all = pos.map((p) => p[axis]);
    const [lo, hi] = [Math.min(...all), Math.max(...all)];
    return (v: number) => Math.round((margin + ((v - lo) / (hi - lo || 1)) * (size - 2 * margin)) * 10) / 10;
  };
  const fx = fit(0, width, 14);
  const fy = fit(1, height, 24);
  return pos.map(([x, y]) => [fx(x), fy(y)]);
}
