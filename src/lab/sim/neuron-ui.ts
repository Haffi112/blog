import { DT, presets, rest, step, synaptic, type Settings, type State } from './neuron';
import { calm, controls, decimals, fill, MONO, stage, type Palette } from './stage';

const root = document.querySelector<HTMLElement>('[data-sim="neuron"]');
if (root) start(root);

function start(root: HTMLElement) {
  const $ = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-${n}]`)!;
  const box = $('ui');
  const t = JSON.parse(box.dataset.strings!) as Record<string, string>;
  const num = decimals(box.dataset.decimal!);
  const kinds = Object.keys(presets) as (keyof typeof presets)[];
  const KEEP = 22000; // steps remembered: 2.2 s at 0.1 ms
  const log = { v: new Float32Array(KEEP), u: new Float32Array(KEEP), ampa: new Float32Array(KEEP), gaba: new Float32Array(KEEP), nmda: new Float32Array(KEEP), i: new Float32Array(KEEP) };
  let now = 0; // steps taken
  let owed = 0;
  let x: State;
  let dc = false;
  let auto = !calm.matches;
  let marks: { at: number; kind: 'ampa' | 'gaba' }[] = [];
  let fired: number[] = [];
  let told = 0;

  const ui = controls(root, num, (p) => {
    if (p === 'type') reset();
    redraw();
    drawPhase();
  });
  const settings = (): Settings => ({
    ...presets[kinds[ui.get('type')]],
    current: ui.get('current'),
    wAmpa: ui.get('wAmpa'),
    wGaba: ui.get('wGaba'),
    wNmda: ui.get('wNmda'),
    maxNmda: ui.get('maxNmda'),
    tauAmpa: ui.get('tauAmpa'),
    tauGaba: ui.get('tauGaba'),
    tauNmda: ui.get('tauNmda')
  });

  function reset() {
    const s = settings();
    x = rest(s);
    // Let it settle first, so the picture starts at rest.
    for (let i = 0; i < 5000; i++) step(x, { ...s, wNmda: 0 }, 0);
    now = 0;
    owed = 0;
    marks = [];
    fired = [];
    for (const k of ['v', 'u', 'ampa', 'gaba', 'nmda'] as const) log[k].fill(x[k]);
    log.i.fill(synaptic(x));
    tell();
  }
  function advance(steps: number) {
    const s = settings();
    for (let k = 0; k < steps; k++) {
      const I = dc ? s.current : 0;
      const spike = step(x, s, I);
      now++;
      const at = now % KEEP;
      log.v[at] = spike ? 30 : x.v;
      log.u[at] = x.u;
      log.ampa[at] = x.ampa;
      log.gaba[at] = x.gaba;
      log.nmda[at] = x.nmda;
      log.i[at] = I + synaptic(x);
      if (spike) fired.push(now);
    }
    fired = fired.filter((f) => f > now - KEEP);
    marks = marks.filter((m) => m.at > now - KEEP);
  }
  function tell() {
    $('status').textContent = fill(t.reading, { v: num(x.v, 1), n: fired.filter((f) => f > now - 1000 / DT).length });
  }
  function setAuto(on: boolean) {
    auto = on;
    $('run').textContent = on ? t.pause : t.run;
    redraw();
  }

  const lines = (c: Palette) => [
    { name: t.v, share: 0.4, lo: -90, hi: 35, ticks: [-80, -40, 0], rows: [{ of: log.v, color: c.ink }] },
    { name: t.u, share: 0.17, lo: -22, hi: 14, ticks: [-20, 0], rows: [{ of: log.u, color: c.muted }] },
    {
      name: t.g,
      share: 0.21,
      lo: 0,
      hi: 0.24,
      ticks: [0],
      rows: [
        { of: log.ampa, color: c.accent, label: t.ampa },
        { of: log.gaba, color: c.inhibit, label: t.gaba },
        { of: log.nmda, color: c.ink, label: t.nmda, dash: [5, 3] }
      ]
    },
    { name: t.i, share: 0.22, lo: -12, hi: 22, ticks: [0], rows: [{ of: log.i, color: c.ink }] }
  ] as { name: string; share: number; lo: number; hi: number; ticks: number[]; rows: { of: Float32Array; color: string; label?: string; dash?: number[] }[] }[];

  const redraw = stage($<HTMLCanvasElement>('trace'), ({ ctx, w, h, c, dt }) => {
    if (auto) {
      owed += (dt * ui.get('speed')) / DT;
      const whole = Math.floor(owed);
      owed -= whole;
      advance(whole);
      if ((told += dt) > 0.2) {
        told = 0;
        tell();
      }
      drawPhase();
    }
    const [L, R] = [44, w - 10];
    const span = Math.round(ui.get('window') / DT);
    const first = now - span;
    const X = (k: number) => L + ((k - first) / span) * (R - L);
    ctx.font = `11px ${MONO}`;
    ctx.lineJoin = 'round';
    let top = 0;
    const H = h - 26;
    // When inputs were sent: ticks along the top.
    for (const m of marks) {
      if (m.at < first) continue;
      ctx.strokeStyle = m.kind === 'ampa' ? c.accent : c.inhibit;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(m.at), 0);
      ctx.lineTo(X(m.at), H);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath();
      if (m.kind === 'ampa') ctx.arc(X(m.at), 6, 4, 0, Math.PI * 2);
      else ctx.rect(X(m.at) - 4, 2, 8, 8);
      ctx.fill();
    }
    for (const band of lines(c)) {
      const bh = band.share * H;
      let { lo, hi } = band;
      // Grow the scale when the trace needs it.
      for (const r of band.rows)
        for (let k = Math.max(0, first); k <= now; k += 5) {
          const v = r.of[k % KEEP];
          if (v > hi) hi = v * 1.05;
          if (v < lo) lo = v * 1.05;
        }
      const [T, B] = [top + 22, top + bh - 8];
      const Y = (v: number) => B - ((v - lo) / (hi - lo)) * (B - T);
      ctx.fillStyle = c.muted;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      let tx = L;
      ctx.fillText(band.name, tx, top + 14);
      tx += ctx.measureText(band.name).width + 18;
      for (const r of band.rows)
        if (r.label) {
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 2;
          ctx.setLineDash(r.dash ?? []);
          ctx.beginPath();
          ctx.moveTo(tx, top + 10);
          ctx.lineTo(tx + 16, top + 10);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillText(r.label, tx + 21, top + 14);
          tx += ctx.measureText(r.label).width + 34;
        }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = c.rule;
      ctx.lineWidth = 1;
      for (const v of band.ticks) {
        ctx.beginPath();
        ctx.moveTo(L, Y(v));
        ctx.lineTo(R, Y(v));
        ctx.stroke();
        ctx.fillText(num(v), L - 7, Y(v));
      }
      for (const r of band.rows) {
        ctx.strokeStyle = r.color;
        ctx.lineWidth = band.rows.length > 1 ? 1.8 : 1.4;
        ctx.setLineDash(r.dash ?? []);
        ctx.beginPath();
        // One column of pixels at a time, lowest to highest, so no spike is lost.
        const cols = Math.ceil(R - L);
        let open = false;
        for (let px = 0; px <= cols; px++) {
          const a = first + Math.floor((px / cols) * span);
          const b = Math.min(now, first + Math.floor(((px + 1) / cols) * span));
          let min = Infinity;
          let max = -Infinity;
          for (let k = a; k <= Math.max(a, b); k++) {
            // Before the start the cell was at rest; the log is filled with that.
            const v = r.of[((k % KEEP) + KEEP) % KEEP];
            if (v < min) min = v;
            if (v > max) max = v;
          }
          if (r.dash) max = min;
          if (open) ctx.lineTo(L + px, Y(max));
          else ctx.moveTo(L + px, Y(max));
          open = true;
          if (max - min > 0.01 * (hi - lo)) ctx.lineTo(L + px, Y(min));
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      top += bh;
    }
    const bar = [10, 20, 50, 100, 200, 500].find((v) => v >= ui.get('window') / 8)!;
    const len = (bar / ui.get('window')) * (R - L);
    ctx.strokeStyle = ctx.fillStyle = c.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(R - len, h - 18);
    ctx.lineTo(R, h - 18);
    ctx.stroke();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'right';
    ctx.fillText(`${bar} ms`, R, h - 4);
    return auto;
  });

  const drawPhase = stage($<HTMLCanvasElement>('phase'), ({ ctx, w, h, c }) => {
    const s = settings();
    const [L, R, T, B] = [44, w - 12, 14, h - 38];
    const [v0, v1, u0, u1] = [-90, 35, -28, 24];
    const X = (v: number) => L + ((v - v0) / (v1 - v0)) * (R - L);
    const Y = (u: number) => B - ((u - u0) / (u1 - u0)) * (B - T);
    ctx.font = `11px ${MONO}`;
    ctx.strokeStyle = c.rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(L, T, R - L, B - T);
    ctx.fillStyle = c.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const v of [-80, -40, 0]) ctx.fillText(num(v), X(v), B + 7);
    ctx.fillText(t.v, (L + R) / 2, B + 22);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const u of [-20, 0, 20]) ctx.fillText(num(u), L - 7, Y(u));
    ctx.save();
    ctx.beginPath();
    ctx.rect(L, T, R - L, B - T);
    ctx.clip();
    const I = dc ? s.current : 0;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = c.accent;
    ctx.beginPath();
    for (let v = v0; v <= v1; v++) ctx.lineTo(X(v), Y(0.04 * v * v + 5 * v + 140 + I + synaptic({ ...x, v })));
    ctx.stroke();
    ctx.strokeStyle = c.muted;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(X(v0), Y(s.b * v0));
    ctx.lineTo(X(v1), Y(s.b * v1));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 1.2;
    const trail = Math.min(now, Math.round(150 / DT));
    for (let part = 0; part < 6; part++) {
      ctx.globalAlpha = 0.12 + part * 0.14;
      ctx.beginPath();
      const a = now - trail + Math.floor((part * trail) / 6);
      const b = now - trail + Math.floor(((part + 1) * trail) / 6);
      for (let k = a; k <= b; k += 2) ctx.lineTo(X(log.v[k % KEEP]), Y(log.u[k % KEEP]));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = c.ink;
    ctx.beginPath();
    ctx.arc(X(x.v), Y(x.u), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const send = (kind: 'ampa' | 'gaba') => {
    x[kind] += ui.get(kind === 'ampa' ? 'wAmpa' : 'wGaba');
    marks.push({ at: now, kind });
    if (!auto) setAuto(true);
    redraw();
  };
  $('ampa').addEventListener('click', () => send('ampa'));
  $('gaba').addEventListener('click', () => send('gaba'));
  $('dc').addEventListener('click', () => {
    dc = !dc;
    $('dc').setAttribute('aria-pressed', String(dc));
    if (!auto) setAuto(true);
  });
  $('run').addEventListener('click', () => setAuto(!auto));
  $('reset').addEventListener('click', () => {
    dc = false;
    $('dc').setAttribute('aria-pressed', 'false');
    reset();
    redraw();
    drawPhase();
  });
  reset();
  setAuto(auto);
}
