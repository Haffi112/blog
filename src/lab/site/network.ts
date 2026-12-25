/**
 * /network/: the site as a network in space. Drawn on a plain 2D canvas with
 * its own perspective, so it needs no library and no WebGL. The card beside
 * the canvas is ordinary HTML and carries everything the picture does.
 */
import type { Kind, SiteGraph } from '~/lib/sitegraph';
import { calm, fill, MONO, stage } from '../sim/stage';
import { neighbours, route, spread } from './spread';

const root = document.querySelector<HTMLElement>('[data-network]');
if (root) start(root);

async function start(root: HTMLElement) {
  const $ = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-${n}]`)!;
  const t = JSON.parse(root.dataset.strings!) as { kinds: Record<Kind, string> } & Record<string, string>;
  const card = $('card');
  let g: SiteGraph;
  try {
    const res = await fetch(root.dataset.src!);
    if (!res.ok) throw new Error(String(res.status));
    g = await res.json();
  } catch {
    $('status').textContent = t.failed;
    return;
  }
  const n = g.nodes.length;
  const near = neighbours(n, g.edges);
  const byId = new Map(g.nodes.map((x, i) => [x.id, i]));
  const ORDER: Kind[] = ['page', 'theme', 'paper', 'project', 'lab', 'post', 'talk', 'course', 'person'];
  for (const list of near) list.sort((a, b) => ORDER.indexOf(g.nodes[a].kind) - ORDER.indexOf(g.nodes[b].kind) || a - b);
  const TAU = Math.PI * 2;

  /* ---- What has been read, and what lit up because of it ---- */
  const KEY = 'network-read';
  let read = new Set<number>();
  try {
    for (const id of JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]) if (byId.has(id)) read.add(byId.get(id)!);
  } catch {
    /* private window: start afresh */
  }
  /** When each node lit up, in seconds of `clock`; Infinity while dark. */
  const since = new Float64Array(n).fill(Infinity);
  let clock = 10;
  for (const i of [...read, ...spread(near, read).flat()]) since[i] = 0;
  const litCount = () => since.reduce((k, s) => k + (s < Infinity ? 1 : 0), 0);

  function visit(i: number) {
    if (!read.has(i)) {
      read.add(i);
      const before = [...since.keys()].filter((k) => since[k] < Infinity);
      if (since[i] === Infinity) since[i] = clock;
      const pace = calm.matches ? 0 : 0.55;
      spread(near, [...before, i]).forEach((round, r) => round.forEach((k) => (since[k] = clock + (r + 1) * pace)));
      try {
        localStorage.setItem(KEY, JSON.stringify([...read].map((k) => g.nodes[k].id)));
      } catch {
        /* nothing to do: progress lasts as long as the page */
      }
    }
    say();
  }
  const say = () => {
    const lit = litCount();
    $('status').textContent = fill(lit === n ? t.all : t.status, { read: read.size, lit, n });
  };

  /* ---- The camera ---- */
  const at = (i: number): [number, number, number] => [g.at[i * 3], g.at[i * 3 + 1], g.at[i * 3 + 2]];
  let here = byId.get(decodeURIComponent(location.hash.slice(1))) ?? 0;
  let focus = at(here);
  let yaw = 0.6;
  let pitch = 0.25;
  let far = 5.2;
  let trip: { way: number[]; t: number; pace: number; focusCard: boolean } | null = null;
  let rested = 0; // seconds since the reader last did something
  let hover = -1;
  let drawn: { i: number; x: number; y: number; r: number }[] = [];

  function go(i: number, focusCard = false) {
    rested = 0;
    if (i === here && !trip) return;
    if (trip) arrive(trip.way.at(-1)!, false);
    if (i === here) return;
    const way = route(near, here, i);
    if (calm.matches || way.length < 2) return arrive(i, focusCard);
    trip = { way, t: 0, pace: Math.min(1.3, 4 / (way.length - 1)), focusCard };
    root.dataset.moving = '';
    redraw();
  }
  function arrive(i: number, focusCard: boolean) {
    trip = null;
    here = i;
    focus = at(i);
    delete root.dataset.moving;
    visit(i);
    show(focusCard);
    redraw();
  }
  /** Travel, and leave an address that can be shared and gone back to. */
  function choose(i: number, focusCard = false) {
    if (i !== here || trip) history.pushState(null, '', `#${encodeURIComponent(g.nodes[i].id)}`);
    go(i, focusCard);
  }
  const fromAddress = () => {
    const i = byId.get(decodeURIComponent(location.hash.slice(1))) ?? 0;
    go(i);
  };
  addEventListener('popstate', fromAddress);

  /* ---- The card ---- */
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) => {
    const e = document.createElement(tag);
    e.className = className;
    if (text) e.textContent = text;
    return e;
  };
  function show(focusCard: boolean) {
    const x = g.nodes[here];
    const title = el('h2', 'net-title', x.title);
    title.tabIndex = -1;
    const parts: HTMLElement[] = [el('p', 'meta', t.kinds[x.kind]), title];
    if (x.meta) parts.push(el('p', 'net-meta', x.meta));
    for (const line of x.text?.split('\n') ?? []) {
      const p = el('p', 'net-text', line);
      if (x.textLang) p.lang = x.textLang;
      parts.push(p);
    }
    const links = el('p', 'net-links');
    if (x.href) {
      const a = el('a', '', t.open);
      a.href = x.href;
      links.append(a);
    }
    for (const l of x.links ?? []) {
      const a = el('a', '', l.label);
      a.href = l.href;
      links.append(a);
    }
    if (links.childElementCount) parts.push(links);
    parts.push(el('p', 'meta net-heading', `${t.neighbours} (${near[here].length})`));
    const list = el('ul', 'net-list');
    for (const i of near[here]) {
      const b = el('button', 'net-go');
      b.type = 'button';
      const state = read.has(i) ? 'read' : since[i] < Infinity ? 'lit' : '';
      b.dataset.state = state;
      b.append(el('span', 'net-dot'), el('span', 'net-name', g.nodes[i].title));
      b.append(el('span', 'net-kind', t.kinds[g.nodes[i].kind] + (state ? `, ${state === 'read' ? t.isRead : t.isLit}` : '')));
      b.addEventListener('click', () => {
        if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
        choose(i, true);
      });
      b.addEventListener('pointerenter', () => {
        hover = i;
        redraw();
      });
      b.addEventListener('pointerleave', () => {
        hover = -1;
        redraw();
      });
      const li = el('li', '');
      li.append(b);
      list.append(li);
    }
    parts.push(list);
    card.replaceChildren(...parts);
    card.scrollTop = 0;
    if (focusCard) title.focus({ preventScroll: true });
  }

  /* ---- The picture ---- */
  const canvas = $<HTMLCanvasElement>('space');
  /** How big each kind is, in the network's own units. */
  const SIZE: Record<Kind, number> = { page: 0.2, theme: 0.18, paper: 0.095, person: 0.065, project: 0.11, course: 0.1, post: 0.11, talk: 0.07, lab: 0.11 };
  const poly = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, sides: number, turn: number) => {
    for (let k = 0; k < sides; k++) ctx.lineTo(x + r * Math.cos(turn + (k * TAU) / sides), y + r * Math.sin(turn + (k * TAU) / sides));
    ctx.closePath();
  };
  function shape(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, r: number) {
    ctx.beginPath();
    if (kind === 'paper') ctx.rect(x - r * 0.72, y - r * 0.95, r * 1.44, r * 1.9);
    else if (kind === 'theme') poly(ctx, x, y, r * 1.15, 4, 0);
    else if (kind === 'project') poly(ctx, x, y, r * 1.2, 3, -TAU / 4);
    else if (kind === 'talk') poly(ctx, x, y, r * 1.2, 3, TAU / 4);
    else if (kind === 'lab') poly(ctx, x, y, r, 6, 0);
    else if (kind === 'course') poly(ctx, x, y, r * 1.1, 5, -TAU / 4);
    else if (kind === 'post') ctx.rect(x - r, y - r * 0.6, r * 2, r * 1.2);
    else ctx.arc(x, y, r, 0, TAU);
  }

  const redraw = stage(canvas, ({ ctx, w, h, c, dt }) => {
    clock += dt;
    rested += dt;
    let spike: [number, number, number] | null = null;
    let dist = far;
    if (trip) {
      trip.t += dt / trip.pace;
      const legs = trip.way.length - 1;
      if (trip.t >= legs) arrive(trip.way[legs], trip.focusCard);
      else {
        const k = Math.floor(trip.t);
        const e = trip.t - k;
        // Slow at the ends of the whole journey, steady in between.
        const s = legs === 1 ? e * e * (3 - 2 * e) : k === 0 ? e * e * (2 - e) : k === legs - 1 ? e * (1 + e - e * e) : e;
        const [a, b] = [at(trip.way[k]), at(trip.way[k + 1])];
        spike = [0, 1, 2].map((d) => a[d] + (b[d] - a[d]) * s) as [number, number, number];
        focus = [0, 1, 2].map((d) => focus[d] + (spike![d] - focus[d]) * Math.min(1, dt * 7)) as [number, number, number];
        yaw += dt * 0.22;
        // Closer in while moving.
        dist = far * (1 - 0.3 * Math.sin((Math.PI * trip.t) / legs));
      }
    } else if (!calm.matches && rested < 25) yaw += dt * 0.03;

    const wide = w > 760;
    const cx = wide ? (w - 400) / 2 : w / 2;
    const cy = wide ? h * 0.54 : h * 0.55;
    const lens = Math.min(wide ? w - 400 : w, h) * 1.05;
    const [sy, cyw, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const see = (p: readonly number[]) => {
      const [x, y, z] = [p[0] - focus[0], p[1] - focus[1], p[2] - focus[2]];
      const x1 = x * cyw - z * sy;
      const z1 = x * sy + z * cyw;
      const y1 = y * cp - z1 * sp;
      const depth = y * sp + z1 * cp + dist;
      const k = lens / Math.max(0.05, depth);
      return { x: cx + x1 * k, y: cy + y1 * k, k, depth };
    };
    const fog = (d: number) => (d < 0.7 ? Math.max(0, (d - 0.25) / 0.45) : Math.max(0.05, Math.min(1, 1.25 - (d - dist * 0.75) / 11)));
    const lit = (i: number) => since[i] <= clock;
    const seen = g.nodes.map((_, i) => see(at(i)));

    // Edges, grouped by how far away they are so each group is one stroke.
    const target = trip ? -1 : here;
    const groups = new Map<number, [number, number][]>();
    for (const e of g.edges) {
      const [a, b] = [seen[e[0]], seen[e[1]]];
      if (a.depth < 0.3 || b.depth < 0.3) continue;
      if ((a.x < 0 && b.x < 0) || (a.x > w && b.x > w) || (a.y < 0 && b.y < 0) || (a.y > h && b.y > h)) continue;
      const own = e[0] === target || e[1] === target || e[0] === hover || e[1] === hover;
      const hot = lit(e[0]) && lit(e[1]);
      const key = Math.round(fog((a.depth + b.depth) / 2) * 6) * 4 + (own ? 2 : 0) + (hot ? 1 : 0);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(e);
    }
    for (const [key, list] of [...groups].sort((a, b) => a[0] - b[0])) {
      const own = (key & 2) > 0;
      const hot = (key & 1) > 0;
      ctx.globalAlpha = ((key >> 2) / 6) * (own ? 0.75 : hot ? 0.34 : 0.2);
      ctx.strokeStyle = hot ? c.accent : c.ink;
      ctx.lineWidth = own ? 1.3 : 0.8;
      ctx.beginPath();
      for (const [a, b] of list) {
        ctx.moveTo(seen[a].x, seen[a].y);
        ctx.lineTo(seen[b].x, seen[b].y);
      }
      ctx.stroke();
    }

    // Nodes, far ones first.
    drawn = [];
    let busy = false;
    const order = [...seen.keys()].filter((i) => seen[i].depth > 0.3).sort((a, b) => seen[b].depth - seen[a].depth);
    for (const i of order) {
      const p = seen[i];
      const { kind } = g.nodes[i];
      const r = Math.max(1.6, Math.min(30, SIZE[kind] * p.k));
      if (p.x < -r || p.x > w + r || p.y < -r || p.y > h + r) continue;
      const age = clock - since[i];
      if (since[i] < Infinity && age < 1) busy = true;
      ctx.globalAlpha = fog(p.depth);
      shape(ctx, kind, p.x, p.y, r);
      ctx.fillStyle = age >= 0 ? c.accent : c.bg;
      ctx.fill();
      ctx.strokeStyle = read.has(i) || i === hover ? c.ink : age >= 0 ? c.accent : c.muted;
      ctx.lineWidth = read.has(i) || i === hover ? 2 : 1.1;
      ctx.stroke();
      if (age >= 0 && age < 1 && !calm.matches) {
        ctx.globalAlpha *= 1 - age;
        ctx.strokeStyle = c.accent;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + age * 26, 0, TAU);
        ctx.stroke();
      }
      if (i === here && !trip) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 7, 0, TAU);
        ctx.stroke();
      }
      drawn.push({ i, x: p.x, y: p.y, r });
    }

    if (spike && trip) {
      const from = see(at(trip.way[Math.floor(trip.t)]));
      const p = see(spike);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = ctx.fillStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (from.depth > 0.3) {
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, TAU);
      ctx.fill();
    }

    // Names: where you are, what you point at, your neighbours, then landmarks.
    const close = new Set(near[here]);
    const rank = (i: number) => (i === hover ? 0 : i === here ? 1 : trip?.way.includes(i) ? 1 : close.has(i) ? 2 : g.nodes[i].kind === 'page' || g.nodes[i].kind === 'theme' ? 3 : 9);
    const taken: [number, number, number, number][] = [];
    const most = wide ? 22 : 9;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    const names = drawn.filter((d) => rank(d.i) < 9).sort((a, b) => rank(a.i) - rank(b.i) || seen[a.i].depth - seen[b.i].depth);
    for (const { i, x, y, r } of names) {
      if (taken.length >= most) break;
      const main = rank(i) < 2;
      ctx.font = main ? `500 13px ${MONO}` : `11px ${MONO}`;
      const full = g.nodes[i].title;
      const max = main ? 44 : 28;
      const text = full.length > max ? `${full.slice(0, max - 1).trimEnd()}…` : full;
      const tw = ctx.measureText(text).width;
      const right = wide ? w - 408 : w - 4;
      let tx = x + r + (i === here ? 13 : 6);
      if (tx + tw > right) tx = x - r - (i === here ? 13 : 6) - tw;
      if (tx < 4) continue;
      const box: [number, number, number, number] = [tx - 3, y - 8, tx + tw + 3, y + 8];
      if (taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
      taken.push(box);
      ctx.globalAlpha = main ? 1 : Math.max(0.55, fog(seen[i].depth));
      ctx.strokeStyle = c.bg;
      ctx.lineWidth = 4;
      ctx.strokeText(text, tx, y);
      ctx.fillStyle = main ? c.ink : c.muted;
      ctx.fillText(text, tx, y);
    }
    ctx.globalAlpha = 1;
    const waiting = since.some((s) => s < Infinity && s > clock);
    return !!trip || busy || waiting || (!calm.matches && rested < 25);
  });

  /* ---- Looking around ---- */
  const hit = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - b.left, e.clientY - b.top];
    let best = -1;
    let least = Infinity;
    for (const d of drawn) {
      const away = Math.hypot(d.x - x, d.y - y) - d.r;
      if (away < (e.pointerType === 'touch' ? 16 : 7) && away <= least) [best, least] = [d.i, away];
    }
    return best;
  };
  const down = new Map<number, { x: number; y: number }>();
  let moved = 0;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    if (!down.size) moved = 0;
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener('pointermove', (e) => {
    const was = down.get(e.pointerId);
    rested = 0;
    if (!was) {
      const i = hit(e);
      canvas.style.cursor = i >= 0 ? 'pointer' : 'grab';
      hover = i;
      return redraw();
    }
    const [dx, dy] = [e.clientX - was.x, e.clientY - was.y];
    if (down.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      yaw -= dx * 0.006;
      pitch = Math.max(-1.4, Math.min(1.4, pitch - dy * 0.006));
    } else {
      const other = [...down].find(([id]) => id !== e.pointerId)![1];
      const ratio = Math.hypot(was.x - other.x, was.y - other.y) / (Math.hypot(e.clientX - other.x, e.clientY - other.y) || 1);
      zoom(ratio);
      moved = 99;
    }
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    redraw();
  });
  const zoom = (by: number) => {
    far = Math.max(1.8, Math.min(18, far * by));
    rested = 0;
    redraw();
  };
  canvas.addEventListener('pointerup', (e) => {
    const click = down.size === 1 && moved < 6;
    down.delete(e.pointerId);
    if (!click) return;
    const i = hit(e);
    if (i >= 0) choose(i);
  });
  canvas.addEventListener('pointercancel', (e) => down.delete(e.pointerId));
  canvas.addEventListener('pointerleave', () => {
    hover = -1;
    redraw();
  });
  // A plain scroll still scrolls the page; Ctrl (what a trackpad pinch sends) zooms.
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoom(Math.exp(e.deltaY * 0.008));
    },
    { passive: false }
  );
  $('closer').addEventListener('click', () => zoom(0.75));
  $('further').addEventListener('click', () => zoom(1.35));

  /* ---- Finding something ---- */
  const input = $<HTMLInputElement>('find');
  const flat = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  $('names').replaceChildren(...[...new Set(g.nodes.map((x) => x.title))].map((v) => new Option(v, v)));
  const look = (partial: boolean) => {
    const q = flat(input.value.trim());
    if (!q) return;
    let i = g.nodes.findIndex((x) => flat(x.title) === q);
    if (i < 0 && partial) i = g.nodes.findIndex((x) => flat(x.title).includes(q));
    if (i < 0) return;
    input.value = '';
    choose(i, partial);
  };
  input.addEventListener('change', () => look(false));
  $('search').addEventListener('submit', (e) => {
    e.preventDefault();
    look(true);
  });
  $('restart').addEventListener('click', () => {
    read = new Set();
    since.fill(Infinity);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* nothing was kept */
    }
    if (here === 0 && !trip) arrive(0, false);
    else choose(0);
  });

  root.dataset.ready = '';
  arrive(here, false);
}
