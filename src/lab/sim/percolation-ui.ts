import { activate, activeCount, begin, makeGraph, outcome, step, type Graph, type Run, type Settings } from './percolation';
import { calm, controls, decimals, fill, MONO, stage } from './stage';

const root = document.querySelector<HTMLElement>('[data-sim="percolation"]');
if (root) start(root);

function start(root: HTMLElement) {
  const $ = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-${n}]`)!;
  const box = $('ui');
  const t = JSON.parse(box.dataset.strings!) as Record<string, string>;
  const num = decimals(box.dataset.decimal!);
  const status = $('status');
  const canvas = $<HTMLCanvasElement>('net');
  const TRAVEL = 0.75; // seconds a signal is on its way
  const TAU = Math.PI * 2;

  let g: Graph;
  let run: Run;
  let pos: [number, number][] = [];
  let sent: [number, number][] = [];
  let clock = 0; // time into the current round
  let auto = false;
  let before: Run;
  let hover = -1;
  let size: [number, number] = [0, 0];

  const ui = controls(root, num, (p) => {
    if (p === 'threshold' || p === 'start') restart();
    else rebuild();
    curve();
  });
  const settings = (): Settings => ({
    plus: ui.get('plus'),
    minus: ui.get('minus'),
    degree: ui.get('degree'),
    threshold: ui.get('threshold'),
    start: ui.get('start')
  });
  const copy = (r: Run): Run => ({ total: r.total.slice(), since: r.since.slice(), fresh: [...r.fresh], round: r.round });

  /** Spread the vertices out: neighbours pull, everyone pushes. */
  function arrange() {
    const n = g.signs.length;
    const [w, h] = size;
    if (!w) return;
    const gap = Math.sqrt((w * h) / n);
    const p = Array.from({ length: n }, (_, i) => {
      const r = Math.sqrt((i + 0.5) / n) * 0.45;
      const a = ((i * 37) % n) * 2.399963;
      return [w / 2 + r * w * Math.cos(a), h / 2 + r * h * Math.sin(a)] as [number, number];
    });
    for (let s = 0; s < 260; s++) {
      const f = p.map(([x, y]) => [(w / 2 - x) * 0.05 * (h / w), (h / 2 - y) * 0.05]);
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const dx = p[i][0] - p[j][0] || 0.1;
          const dy = p[i][1] - p[j][1] || 0.1;
          const k = (gap * gap * 0.16) / Math.max(25, dx * dx + dy * dy);
          f[i][0] += dx * k;
          f[i][1] += dy * k;
          f[j][0] -= dx * k;
          f[j][1] -= dy * k;
        }
      for (const [a, b] of g.edges) {
        const k = 0.9 / Math.max(g.near[a].length, g.near[b].length) / 2.5;
        const dx = (p[b][0] - p[a][0]) * k;
        const dy = (p[b][1] - p[a][1]) * k;
        f[a][0] += dx;
        f[a][1] += dy;
        f[b][0] -= dx;
        f[b][1] -= dy;
      }
      const most = 16 * (1 - s / 260) + 0.3;
      for (let i = 0; i < n; i++) {
        const d = Math.hypot(f[i][0], f[i][1]) || 1;
        const m = Math.min(d, most) / d;
        p[i][0] += f[i][0] * m;
        p[i][1] += f[i][1] * m;
      }
    }
    // Stretch the result to fill the frame.
    const fit = (axis: 0 | 1, size: number) => {
      const all = p.map((q) => q[axis]);
      const [lo, hi] = [Math.min(...all), Math.max(...all)];
      return (v: number) => 20 + ((v - lo) / (hi - lo || 1)) * (size - 40);
    };
    const [fx, fy] = [fit(0, w), fit(1, h)];
    pos = p.map(([x, y]) => [fx(x), fy(y)]);
  }

  function rebuild() {
    g = makeGraph(settings());
    arrange();
    restart();
  }
  function restart() {
    run = begin(g, settings());
    before = copy(run);
    sent = [];
    clock = 0;
    setAuto(false);
    say();
  }
  function setAuto(on: boolean) {
    auto = on;
    $('run').textContent = on ? t.pause : t.run;
    if (on && !sent.length) advance();
    redraw();
  }
  function advance() {
    if (!run.fresh.length) return;
    before = copy(run);
    sent = step(g, run, settings().threshold);
    clock = 0;
    if (calm.matches) land();
    redraw();
  }
  function land() {
    sent = [];
    before = copy(run);
    say();
    if (!run.fresh.length) setAuto(false);
  }
  function say() {
    const k = activeCount(run);
    const n = g.signs.length;
    const v = { r: run.round, k, n, p: Math.round((100 * k) / n) };
    const over = !run.fresh.length;
    status.textContent = fill(!k ? t.none : over ? (run.round > 1 ? t.done : t.stuck) : run.round ? t.going : t.ready, { ...v, r: over ? Math.max(1, run.round - 1) : run.round });
    $<HTMLButtonElement>('next').disabled = $<HTMLButtonElement>('run').disabled = over;
    drawCurve();
  }

  const redraw = stage(
    canvas,
    ({ ctx, c, dt }) => {
      const K = settings().threshold;
      if (sent.length || (auto && run.fresh.length)) clock += dt;
      if (sent.length && clock >= TRAVEL) land();
      else if (!sent.length && auto && clock > TRAVEL + 0.25) advance();
      const e = Math.min(1, clock / TRAVEL);
      const ease = e * e * (3 - 2 * e);
      const shown = sent.length ? before : run;

      ctx.lineWidth = 0.8;
      ctx.strokeStyle = c.ink;
      ctx.globalAlpha = 0.13;
      ctx.beginPath();
      for (const [a, b] of g.edges) {
        ctx.moveTo(...pos[a]);
        ctx.lineTo(...pos[b]);
      }
      ctx.stroke();
      if (hover >= 0) {
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        for (const b of g.near[hover]) {
          ctx.moveTo(...pos[hover]);
          ctx.lineTo(...pos[b]);
        }
        ctx.stroke();
      }
      for (const sign of [1, -1]) {
        ctx.strokeStyle = ctx.fillStyle = sign > 0 ? c.accent : c.inhibit;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        const at = sent.filter(([a]) => g.signs[a] === sign).map(([a, b]) => [pos[a], pos[b], [pos[a][0] + (pos[b][0] - pos[a][0]) * ease, pos[a][1] + (pos[b][1] - pos[a][1]) * ease]]);
        for (const [a, , m] of at) {
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(m[0], m[1]);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        for (const [, , m] of at) {
          ctx.beginPath();
          ctx.arc(m[0], m[1], 2.4, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      const R = Math.max(5, Math.min(8.5, Math.sqrt((size[0] * size[1]) / g.signs.length) / 9));
      pos.forEach(([x, y], i) => {
        const plus = g.signs[i] > 0;
        const on = shown.since[i] >= 0;
        const color = plus ? c.accent : c.inhibit;
        const r = R + (shown.fresh.includes(i) ? 2 : 0);
        ctx.beginPath();
        if (plus) ctx.arc(x, y, r, 0, TAU);
        else ctx.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76);
        ctx.fillStyle = on ? color : c.bg;
        ctx.fill();
        ctx.lineWidth = i === hover ? 2.2 : 1.3;
        ctx.strokeStyle = on ? color : i === hover ? c.ink : c.faint;
        ctx.stroke();
        const have = shown.total[i];
        if (!on && have) {
          // Charge so far: rust towards the threshold, slate below zero.
          ctx.beginPath();
          const a = (Math.min(1, Math.abs(have) / K) * TAU);
          ctx.arc(x, y, r + 3.2, -TAU / 4, -TAU / 4 + (have > 0 ? a : -a), have < 0);
          ctx.strokeStyle = have > 0 ? c.accent : c.inhibit;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
      return sent.length > 0 || (auto && run.fresh.length > 0);
    },
    (w, h) => {
      size = [w, h];
      if (g) arrange();
    }
  );

  const nearest = (e: MouseEvent) => {
    const b = canvas.getBoundingClientRect();
    let best = -1;
    let least = 24;
    pos.forEach(([x, y], i) => {
      const d = Math.hypot(x - e.clientX + b.left, y - e.clientY + b.top);
      if (d < least) [best, least] = [i, d];
    });
    return best;
  };
  canvas.addEventListener('pointermove', (e) => {
    const i = nearest(e);
    canvas.style.cursor = i >= 0 ? 'pointer' : '';
    if (i !== hover) {
      hover = i;
      redraw();
    }
  });
  canvas.addEventListener('pointerleave', () => {
    hover = -1;
    redraw();
  });
  canvas.addEventListener('click', (e) => {
    const i = nearest(e);
    if (i < 0) return;
    if (sent.length) land();
    activate(run, i, settings().threshold);
    before = copy(run);
    say();
    redraw();
  });
  $('next').addEventListener('click', () => {
    if (sent.length) land();
    setAuto(false);
    advance();
  });
  $('run').addEventListener('click', () => setAuto(!auto));
  $('start').addEventListener('click', restart);
  $('graph').addEventListener('click', rebuild);

  /* The second chart: many networks at every starting chance. */
  const GRID = Array.from({ length: 26 }, (_, i) => i / 50);
  const EACH = 24;
  let dots: number[][] = [];
  let job = 0;
  function curve() {
    const mine = ++job;
    const s = settings();
    dots = [];
    const next = () => {
      if (mine !== job) return;
      const until = performance.now() + 10;
      while (dots.length < GRID.length && performance.now() < until) {
        const start = GRID[dots.length];
        dots.push(Array.from({ length: EACH }, () => outcome({ ...s, start })));
      }
      drawCurve();
      if (dots.length < GRID.length) setTimeout(next);
    };
    clearTimeout(wait);
    wait = window.setTimeout(next, 120);
  }
  let wait = 0;
  const drawCurve = stage($<HTMLCanvasElement>('curve'), ({ ctx, w, h, c }) => {
    const [L, R, T, B] = [44, w - 14, 14, h - 40];
    const X = (v: number) => L + (v / 0.5) * (R - L);
    const Y = (v: number) => B - v * (B - T);
    ctx.font = `11px ${MONO}`;
    ctx.fillStyle = c.muted;
    ctx.strokeStyle = c.rule;
    ctx.lineWidth = 1;
    for (const v of [0, 0.5, 1]) {
      ctx.beginPath();
      ctx.moveTo(L, Y(v));
      ctx.lineTo(R, Y(v));
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${v * 100}%`, L - 8, Y(v));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const v of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) ctx.fillText(num(v, 1), X(v), B + 8);
    ctx.fillText(t.x, (L + R) / 2, B + 24);
    const s = settings();
    ctx.strokeStyle = c.ink;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(X(s.start), T);
    ctx.lineTo(X(s.start), B);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.ink;
    ctx.globalAlpha = 0.22;
    dots.forEach((all, i) =>
      all.forEach((v, k) => {
        ctx.beginPath();
        ctx.arc(X(GRID[i]) + ((k % 5) - 2) * 1.1, Y(v), 1.7, 0, TAU);
        ctx.fill();
      })
    );
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    dots.forEach((all, i) => {
      const mean = all.reduce((a, b) => a + b, 0) / all.length;
      if (i) ctx.lineTo(X(GRID[i]), Y(mean));
      else ctx.moveTo(X(GRID[i]), Y(mean));
    });
    ctx.stroke();
    if (run && !run.fresh.length && activeCount(run)) {
      ctx.beginPath();
      ctx.arc(X(s.start), Y(activeCount(run) / g.signs.length), 5, 0, TAU);
      ctx.fillStyle = c.accent;
      ctx.fill();
      ctx.strokeStyle = c.bg;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
  rebuild();
  curve();
}
