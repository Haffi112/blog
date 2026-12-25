/**
 * The whole site as a network, for the 3D view (/network/). Nodes are the
 * site's pages, research themes, papers, people, projects, courses, posts,
 * talks and the pieces of the Lab; edges are relations that really exist
 * (wrote, supervises, belongs to). Built from the same content files as the
 * pages, so a new entry appears here by itself.
 */
import { getCollection } from 'astro:content';
import publications from '~/data/publications.json';
import type { Publication } from '~/data/publications.schema';
import { aiSeries } from '~/data/series';
import { simulations } from '~/data/simulations';
import { themes } from '~/data/themes';
import { places } from '~/i18n/ui';
import { fallbackLang, formatDate, localizePath, pick, useTranslations, type Lang } from '~/i18n/utils';
import { buildNetwork, plain } from './coauthors';
import { displayAuthors } from './format-authors';
import { getPostsFor, postSlug, postUrl } from './posts';
import { place } from './layout3d';

export type Kind = 'page' | 'theme' | 'paper' | 'person' | 'project' | 'course' | 'post' | 'talk' | 'lab';

export interface SiteNode {
  id: string;
  kind: Kind;
  title: string;
  /** One line under the title: authors and venue, date and place. */
  meta?: string;
  text?: string;
  /** Set when `text` is in English on an Icelandic page. */
  textLang?: 'en';
  /** The same thing on the ordinary site. */
  href?: string;
  /** Somewhere else to read more: the paper itself, a repository. */
  links?: { label: string; href: string }[];
}
export interface SiteGraph {
  nodes: SiteNode[];
  edges: [number, number][];
  /** x, y, z of each node in turn. */
  at: number[];
}

/** Posts about percolation belong with the mathematics. */
const PERCOLATION = /percolation/;

export async function siteGraph(lang: Lang): Promise<SiteGraph> {
  const t = useTranslations(lang);
  const nodes: SiteNode[] = [];
  const index = new Map<string, number>();
  const pairs = new Set<string>();
  const add = (n: SiteNode) => {
    if (index.has(n.id)) throw new Error(`site graph: two nodes are called ${n.id}`);
    // YAML and MDX wrap their lines; here a paragraph is one line.
    index.set(n.id, nodes.push({ ...n, text: n.text?.replace(/\s+/g, ' ').trim(), href: n.href && localizePath(n.href, lang) }) - 1);
    return n.id;
  };
  const tie = (a: string, b: string) => {
    const [x, y] = [index.get(a), index.get(b)];
    if (x === undefined || y === undefined) throw new Error(`site graph: no node for ${a} – ${b}`);
    if (x !== y) pairs.add(x < y ? `${x},${y}` : `${y},${x}`);
  };
  const date = (d: Date) => formatDate(d, lang, { year: 'numeric', month: 'long', day: 'numeric' });

  add({ id: 'me', kind: 'page', title: 'Hafsteinn Einarsson', meta: t.hero.affiliation.join(', '), text: t.network.me, href: '/about/' });
  for (const [id, title, text] of [
    ['research', t.nav.research, t.research.lede],
    ['publications', t.nav.publications, t.network.publications(publications.length)],
    ['teaching', t.nav.teaching, t.teaching.lede],
    ['group', t.nav.group, t.group.lede],
    ['writing', t.nav.writing, t.writing.lede],
    ['lab', t.lab.title, t.lab.lede]
  ] as const) {
    add({ id, kind: 'page', title, text, href: `/${id}/` });
    tie('me', id);
  }

  for (const th of themes) {
    add({ id: th.code, kind: 'theme', title: th.title[lang], text: th.body[lang], href: `/publications/#${th.code}` });
    tie('research', th.code);
  }

  const pubs = publications as unknown as Publication[];
  const net = buildNetwork(pubs);
  const slug = (s: string) => plain(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const personId = net.people.map((p) => (p.me ? 'me' : `person-${slug(p.name)}`));
  net.people.forEach((p, i) => {
    if (p.me) return;
    add({
      id: personId[i],
      kind: 'person',
      title: p.name,
      text: t.network.coauthor(p.papers.length, p.since)
    });
  });
  const byId = new Map(pubs.map((p) => [p.id, p]));
  for (const paper of net.papers) {
    const p = byId.get(paper.id)!;
    const id = `paper-${p.id}`;
    const links = (Object.entries(p.links ?? {}) as [keyof typeof t.pub.links, string][])
      .filter(([, href]) => href)
      .map(([k, href]) => ({ label: t.pub.links[k], href }));
    add({
      id,
      kind: 'paper',
      title: p.title,
      meta: `${displayAuthors(p.authors).map((a) => a.text).join(', ')} · ${p.venue ? `${p.venue} · ` : ''}${p.year}`,
      text: pick(lang, p.summary, p.summary_is)?.trim(),
      textLang: p.summary ? fallbackLang(lang, p.summary_is) : undefined,
      href: p.theme ? `/publications/#${p.theme}` : '/publications/',
      links
    });
    if (p.theme) tie(id, p.theme);
    if (p.selected) tie(id, 'publications');
    for (const i of paper.people) if (i) tie(id, personId[i]);
    // Alone on it: then it hangs on me.
    if (paper.people.length === 1) tie(id, 'me');
  }

  // Students: the same person as a co-author when first and last name agree.
  const ends = (name: string) => {
    const w = plain(name).split(/\s+/);
    return `${w[0]} ${w.at(-1)}`;
  };
  const known = new Map(net.people.flatMap((p, i) => (p.me ? [] : [[ends(p.name), personId[i]] as const])));
  const students = (await getCollection('students')).map((s) => s.data).sort((a, b) => a.name.localeCompare(b.name, 'is') || a.role.localeCompare(b.role));
  for (const s of students) {
    const key = ends(s.name);
    let id = known.get(key);
    if (!id) {
      id = add({ id: `person-${slug(s.name)}`, kind: 'person', title: s.name });
      known.set(key, id);
    }
    const node = nodes[index.get(id)!];
    const title = pick(lang, s.title, s.title_is);
    node.meta = [node.meta, t.group.roles[s.role]].filter(Boolean).join(' · ');
    if (title) node.text = [node.text, title].filter(Boolean).join('\n');
    node.href = localizePath(`/group/#${s.role}`, lang);
    tie(id, 'group');
  }

  // Projects sit with their theme and with the papers that name them.
  for (const { id: file, data: p } of (await getCollection('projects')).sort((a, b) => a.id.localeCompare(b.id))) {
    const id = add({
      id: `project-${file}`,
      kind: 'project',
      title: pick(lang, p.name, p.name_is),
      text: pick(lang, p.summary, p.summary_is).trim(),
      textLang: fallbackLang(lang, p.summary_is),
      href: '/research/#projects',
      links: (Object.entries(p.links) as [string, string][]).map(([, href]) => ({ label: new URL(href).hostname.replace(/^www\./, ''), href }))
    });
    tie(id, 'research');
    for (const th of themes) if (p.tags.includes(th.code)) tie(id, th.code);
    const name = p.name.split(/ family| - /)[0].toLowerCase();
    for (const q of pubs) if (q.title.toLowerCase().includes(name)) tie(id, `paper-${q.id}`);
  }

  for (const { id: file, data: c } of (await getCollection('teaching')).sort((a, b) => a.id.localeCompare(b.id))) {
    add({
      id: `course-${file}`,
      kind: 'course',
      title: pick(lang, c.title, c.title_is),
      text: pick(lang, c.description, c.description_is).trim(),
      textLang: fallbackLang(lang, c.description_is),
      href: '/teaching/'
    });
    tie(`course-${file}`, 'teaching');
  }
  tie('course-algorithms', 'discrete-math');
  tie('course-discrete-mathematics', 'discrete-math');
  tie('course-llms-in-icelandic', 'nlp-is');
  tie('course-nlp-business-intelligence', 'nlp-is');

  let last: string | undefined;
  for (const p of await getPostsFor(lang)) {
    const name = postSlug(p);
    const id = add({ id: `post-${name}`, kind: 'post', title: p.data.title, meta: date(p.data.date), text: p.data.excerpt, href: postUrl(p) });
    tie(id, 'writing');
    if (PERCOLATION.test(name)) {
      tie(id, 'discrete-math');
      if (last) tie(id, last);
      last = id;
    }
    if (name === 'lif-neuron') tie(id, 'comp-neuro');
  }

  // Talks hang together in time, each with the two before it.
  const earlier: string[] = [];
  for (const { id: file, data: k } of (await getCollection('talks')).sort((a, b) => a.data.date.getTime() - b.data.date.getTime() || a.id.localeCompare(b.id))) {
    const where = k.location && (lang === 'is' ? places[k.location] ?? k.location : k.location);
    const id = add({
      id: `talk-${file}`,
      kind: 'talk',
      title: pick(lang, k.title, k.title_is),
      meta: [date(k.date), pick(lang, k.venue, k.venue_is), where].filter(Boolean).join(' · '),
      href: '/writing/#talks',
      links: k.link ? [{ label: new URL(k.link).hostname.replace(/^www\./, ''), href: k.link }] : undefined
    });
    if (!earlier.length) tie(id, 'writing');
    for (const e of earlier.slice(-2)) tie(id, e);
    earlier.push(id);
  }
  if (earlier.length) tie(earlier.at(-1)!, 'writing');

  add({ id: 'series', kind: 'post', title: lang === 'is' ? aiSeries.title_is : aiSeries.title_en, meta: String(aiSeries.year), text: t.series.description, href: '/writing/#videos' });
  tie('series', 'writing');
  tie('series', 'post-making-an-ai-risk-series-with-ai');

  for (const [id, anchor, to] of [
    ['gap', 'gap', ['nlp-is', 'project-icelandic-modernbert']],
    ['live', 'live', ['nlp-is', 'project-icelandic-modernbert']],
    ['pronoun', 'pronoun', ['nlp-is']],
    ['maze', 'maze', ['project-mazeeval']],
    ['coauthors', 'network', ['discrete-math', 'publications']]
  ] as const) {
    add({ id: `lab-${id}`, kind: 'lab', title: t.lab.sections[anchor], text: t.network.lab[id], href: `/lab/#${anchor}` });
    tie(`lab-${id}`, 'lab');
    for (const other of to) tie(`lab-${id}`, other);
  }
  for (const [id, to] of [
    ['percolation', ['discrete-math', 'post-bootstrap-percolation', 'post-percolation-with-inhibition']],
    ['homeostasis', ['comp-neuro']],
    ['neuron', ['comp-neuro', 'post-lif-neuron']]
  ] as const) {
    add({ id: `lab-${id}`, kind: 'lab', title: t.lab.sims[id].title, text: t.lab.sims[id].blurb, href: simulations[id] });
    tie(`lab-${id}`, 'lab');
    for (const other of to) tie(`lab-${id}`, other);
  }

  const edges = [...pairs].map((p) => p.split(',').map(Number) as [number, number]);
  return { nodes, edges, at: place(nodes.length, edges) };
}
