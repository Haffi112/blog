/**
 * What every canvas drawing in the Lab needs: sharp pixels, the theme's
 * colours, and an animation loop that only runs when there is something to
 * animate and somebody to see it.
 */
export interface Palette {
  ink: string;
  muted: string;
  faint: string;
  rule: string;
  bg: string;
  elev: string;
  accent: string;
  /** Slate: reserved for inhibition, as in the front page's field. */
  inhibit: string;
}

const TOKENS: Record<keyof Palette, string> = {
  ink: '--color-ink',
  muted: '--color-ink-muted',
  faint: '--color-ink-faint',
  rule: '--color-rule',
  bg: '--color-bg',
  elev: '--color-bg-elev',
  accent: '--color-accent-primary',
  inhibit: '--color-info'
};

/** The browser's own notation for each colour; canvas takes it as it is. */
export function palette(): Palette {
  const probe = document.createElement('span');
  document.body.append(probe);
  const out = {} as Palette;
  for (const k of Object.keys(TOKENS) as (keyof Palette)[]) {
    probe.style.color = `var(${TOKENS[k]})`;
    out[k] = getComputedStyle(probe).color;
  }
  probe.remove();
  return out;
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';

export interface Frame {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  c: Palette;
  /** Seconds since the last frame; 0 for a redraw. */
  dt: number;
}

/**
 * `draw` returns true to be called again on the next frame. Call the
 * returned function to draw again after something changed.
 */
export function stage(canvas: HTMLCanvasElement, draw: (f: Frame) => boolean | void, onSize?: (w: number, h: number) => void) {
  const ctx = canvas.getContext('2d')!;
  let c = palette();
  let w = 0;
  let h = 0;
  let frame = 0;
  let last = 0;
  let seen = true;
  const tick = (now: number) => {
    frame = 0;
    if (!w || !h) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const more = draw({ ctx, w, h, c, dt });
    last = more ? now : 0;
    if (more && seen && !frame) frame = requestAnimationFrame(tick);
  };
  const redraw = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => {
    const box = canvas.getBoundingClientRect();
    if (!box.width || (box.width === w && box.height === h)) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    [w, h] = [box.width, box.height];
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    onSize?.(w, h);
    redraw();
  }).observe(canvas);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) {
      last = 0;
      redraw();
    }
  }).observe(canvas);
  new MutationObserver(() => {
    c = palette();
    redraw();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.fonts?.ready.then(redraw);
  return redraw;
}

/** Numbers with the page's decimal mark; browsers may lack an Icelandic locale. */
export const decimals = (mark: string) => (v: number, digits = 0) => v.toFixed(digits).replace('.', mark).replace('-', '−');

/** The sliders and radio groups of a simulation, by `data-p` name. */
export function controls(root: HTMLElement, num: (v: number, d?: number) => string, changed: (name: string) => void) {
  const inputs = [...root.querySelectorAll<HTMLInputElement>('input[data-p]')];
  const show = (el: HTMLInputElement) => {
    const out = el.closest('label')?.querySelector('output');
    if (out) out.textContent = num(+el.value, (el.step.split('.')[1] ?? '').length);
  };
  for (const el of inputs) {
    show(el);
    el.addEventListener('input', () => {
      show(el);
      changed(el.dataset.p!);
    });
  }
  const named = (p: string) => inputs.filter((el) => el.dataset.p === p);
  return {
    get: (p: string) => {
      const all = named(p);
      return +(all.find((el) => el.type !== 'radio' || el.checked) ?? all[0]).value;
    },
    set: (p: string, v: number) => {
      for (const el of named(p)) {
        if (el.type === 'radio') el.checked = +el.value === v;
        else {
          el.value = String(v);
          show(el);
        }
      }
    }
  };
}

export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
