import { create, draw, learn, strongCount, type Phase, type Settings, type Synapse } from './homeostasis';
import { calm, controls, decimals, fill, MONO, stage } from './stage';

const root = document.querySelector<HTMLElement>('[data-sim="homeostasis"]');
if (root) start(root);

function start(root: HTMLElement) {
  const $ = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-${n}]`)!;
  const box = $('ui');
  const t = JSON.parse(box.dataset.strings!) as Record<string, string>;
  const num = decimals(box.dataset.decimal!);
  const status = $('status');
  const TAU = Math.PI * 2;

  let cells: Synapse[] = [];
  let was: Synapse[] = []; // as they were while the shown phase ran
  let phase: Phase | null = null;
  let at = 1; // how far into the shown phase, 0 to 1; above 1 it is over
  let count = 0;
  let auto = false;
  let past: number[] = [];

  const ui = controls(root, num, (p) => {
    if (p === 'inputs' || p === 'strong') reset();
    else {
      say();
      redraw();
      drawPast();
    }
  });
  const settings = (): Settings => ({
    inputs: ui.get('inputs'),
    strong: Math.min(ui.get('strong'), ui.get('inputs')),
    threshold: ui.get('threshold'),
    decay: ui.get('decay'),
    lower: -ui.get('limit'),
    upper: ui.get('limit'),
    pUp: ui.get('chance'),
    pDown: ui.get('chance')
  });

  function reset() {
    cells = create(settings());
    was = cells;
    phase = null;
    count = 0;
    past = [strongCount(cells)];
    at = 2;
    setAuto(false);
    say();
    redraw();
    drawPast();
  }
  function setAuto(on: boolean) {
    auto = on;
    $('run').textContent = on ? t.pause : t.run;
    if (on && at >= 1) begin();
  }
  function begin() {
    phase = draw(cells, settings());
    was = cells.map((c) => ({ ...c }));
    at = calm.matches ? 1 : 0;
    if (calm.matches) finish();
    redraw();
  }
  function finish() {
    if (!phase) return;
    at = 1;
    learn(cells, phase, settings());
    count++;
    past.push(strongCount(cells));
    if (past.length > 400) past.shift();
    say();
    drawPast();
  }
  function say() {
    const s = settings();
    const v = { i: count, s: strongCount(cells), n: cells.length, k: s.threshold };
    status.textContent = fill(!phase ? t.ready : phase.fired === null ? t.quiet : t.fired, v);
  }

  const redraw = stage($<HTMLCanvasElement>('rows'), ({ ctx, w, h, c, dt }) => {
    const speed = ui.get('speed');
    // The rest between phases is a quarter as long as the phase.
    if (phase && at < 1) {
      at += dt * speed * 1.25;
      if (at >= 1) finish();
    } else if (auto) {
      at += dt * speed * 1.25;
      if (at > 1.25) begin();
    }
    const s = settings();
    const n = cells.length;
    const [T, B] = [30, h - 26];
    const row = (B - T) / n;
    const memW = Math.max(84, w * 0.26);
    const [L, R] = [34, w - memW - 30];
    const [ML, MR] = [w - memW - 6, w - 10];
    const X = (v: number) => L + v * (R - L);
    // The scale follows the limits, so there is room to see them passed.
    const wide = Math.min(1, s.upper * 2.2);
    const M = (v: number) => (ML + MR) / 2 + Math.max(-1, Math.min(1, v / wide)) * ((MR - ML) / 2);
    const now = Math.min(1, at);
    const y0 = (i: number) => T + (i + 0.5) * row;
    const fired = phase?.fired ?? null;
    const hit = fired !== null && now >= fired;
    ctx.font = `11px ${MONO}`;
    ctx.textBaseline = 'alphabetic';

    // Before and after the target fires.
    if (phase && hit) {
      ctx.globalAlpha = 0.07;
      ctx.fillStyle = c.accent;
      ctx.fillRect(L, T, X(fired!) - L, B - T);
      ctx.fillStyle = c.inhibit;
      ctx.fillRect(X(fired!), T, X(now) - X(fired!), B - T);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = c.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      ctx.moveTo(L, y0(i));
      ctx.lineTo(R, y0(i));
      ctx.moveTo(ML, y0(i));
      ctx.lineTo(MR, y0(i));
    }
    ctx.stroke();
    ctx.strokeStyle = c.faint;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    for (const v of [s.lower, s.upper]) {
      ctx.moveTo(M(v), T);
      ctx.lineTo(M(v), B);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const r = Math.max(2.4, Math.min(5.5, row * 0.32));
    const cellsNow = at >= 1 ? cells : was;
    cellsNow.forEach((cell, i) => {
      const y = y0(i);
      const changed = at >= 1 && phase?.switched.includes(i);
      ctx.beginPath();
      ctx.arc(16, y, r, 0, TAU);
      ctx.fillStyle = cell.strong ? c.ink : c.bg;
      ctx.fill();
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (changed) {
        ctx.beginPath();
        ctx.arc(16, y, r + 3, 0, TAU);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      if (phase && phase.times[i] <= now) {
        const strong = was[i].strong;
        const late = hit && phase.times[i] > fired!;
        ctx.strokeStyle = fired === null || !hit ? c.ink : late ? c.inhibit : c.accent;
        ctx.lineWidth = strong ? 3 : 1.2;
        ctx.beginPath();
        ctx.moveTo(X(phase.times[i]), y - row * 0.38);
        ctx.lineTo(X(phase.times[i]), y + row * 0.38);
        ctx.stroke();
      }
      ctx.strokeStyle = cell.memory >= 0 ? c.accent : c.inhibit;
      ctx.lineWidth = Math.min(4, row * 0.36);
      ctx.beginPath();
      ctx.moveTo(M(0), y);
      ctx.lineTo(M(cell.memory), y);
      ctx.stroke();
    });
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M(0), T);
    ctx.lineTo(M(0), B);
    ctx.stroke();

    ctx.fillStyle = c.muted;
    ctx.textAlign = 'left';
    ctx.fillText(t.time, L, h - 8);
    ctx.textAlign = 'center';
    ctx.fillText(t.memory, M(0), h - 8);
    if (hit) {
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(X(fired!), T - 6);
      ctx.lineTo(X(fired!), B);
      ctx.stroke();
      ctx.fillStyle = c.ink;
      const half = ctx.measureText(t.fires).width / 2;
      ctx.fillText(t.fires, Math.max(L + half, Math.min(R - half, X(fired!))), T - 12);
    } else if (phase && at >= 1) {
      ctx.fillStyle = c.ink;
      ctx.fillText(t.silent, (L + R) / 2, T - 12);
    }
    return (phase !== null && at < 1) || auto;
  });

  const drawPast = stage($<HTMLCanvasElement>('past'), ({ ctx, w, h, c }) => {
    const n = cells.length;
    const [L, R, T, B] = [34, w - 12, 26, h - 14];
    const Y = (v: number) => B - (v / n) * (B - T);
    ctx.font = `11px ${MONO}`;
    ctx.fillStyle = c.muted;
    ctx.fillText(t.history, L, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = c.rule;
    ctx.lineWidth = 1;
    for (const v of [0, n]) {
      ctx.beginPath();
      ctx.moveTo(L, Y(v));
      ctx.lineTo(R, Y(v));
      ctx.stroke();
      ctx.fillText(String(v), L - 7, Y(v));
    }
    const twice = 2 * ui.get('threshold');
    if (twice <= n) {
      ctx.strokeStyle = c.accent;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(L, Y(twice));
      ctx.lineTo(R, Y(twice));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c.accent;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(`${t.twice} (${twice})`, R, Y(twice) - 6 < T ? Y(twice) + 14 : Y(twice) - 6);
    }
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const span = Math.max(100, past.length - 1);
    past.forEach((v, i) => {
      const x = L + (i / span) * (R - L);
      if (i) ctx.lineTo(x, Y(v));
      else ctx.moveTo(x, Y(v));
    });
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(L + ((past.length - 1) / span) * (R - L), Y(past.at(-1)!), 3.5, 0, TAU);
    ctx.fillStyle = c.ink;
    ctx.fill();
    ctx.textAlign = 'left';
  });

  $('one').addEventListener('click', () => {
    if (at < 1) finish();
    setAuto(false);
    begin();
  });
  $('run').addEventListener('click', () => {
    setAuto(!auto);
    redraw();
  });
  $('skip').addEventListener('click', () => {
    if (phase && at < 1) finish();
    const s = settings();
    for (let i = 0; i < 100; i++) {
      phase = draw(cells, s);
      was = cells.map((c) => ({ ...c }));
      learn(cells, phase, s);
      count++;
      past.push(strongCount(cells));
    }
    past = past.slice(-400);
    at = 1;
    say();
    redraw();
    drawPast();
  });
  $('reset').addEventListener('click', reset);
  reset();
}
