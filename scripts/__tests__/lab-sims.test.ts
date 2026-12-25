import { describe, expect, it } from 'vitest';
import * as P from '../../src/lab/sim/percolation';
import * as H from '../../src/lab/sim/homeostasis';
import * as N from '../../src/lab/sim/neuron';

/** A seeded generator, so the averages below never flicker. */
function seeded(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('percolation', () => {
  it('switches a cell on at the threshold, and inhibition counts against it', () => {
    // 0, 1 excite and 3 inhibits; all three are joined to 2.
    const g: P.Graph = { signs: Int8Array.from([1, 1, 1, -1]), near: [[2], [2], [0, 1, 3], [2]], edges: [[0, 2], [1, 2], [2, 3]] };
    const s = { plus: 3, minus: 1, degree: 1, threshold: 2, start: 0 };
    const go = (...on: number[]) => {
      const run = P.begin(g, s);
      on.forEach((i) => P.activate(run, i, 2));
      P.step(g, run, 2);
      return [run.since[2], run.total[2]];
    };
    expect(go(0, 1)).toEqual([1, 2]);
    expect(go(0, 1, 3)).toEqual([-1, 1]);
    expect(go(3)).toEqual([-1, -1]);
  });

  it('is nearly all or nothing at the default settings', () => {
    const rnd = seeded(1);
    const ends = Array.from({ length: 300 }, () => P.outcome({ plus: 60, minus: 15, degree: 6, threshold: 2, start: 0.08 }, rnd));
    const between = ends.filter((v) => v > 0.3 && v < 0.7).length;
    expect(ends.filter((v) => v <= 0.3).length).toBeGreaterThan(15);
    expect(ends.filter((v) => v >= 0.7).length).toBeGreaterThan(150);
    expect(between).toBeLessThan(45);
  });
});

describe('homeostasis', () => {
  const s = { inputs: 30, strong: 15, threshold: 10, decay: 0.95, lower: -0.25, upper: 0.25, pUp: 0.1, pDown: 0.1 };
  const settle = (over: Partial<H.Settings>) => {
    const all = { ...s, ...over };
    const rnd = seeded(2);
    const cells = H.create(all);
    let sum = 0;
    for (let i = 0; i < 4000; i++) {
      H.learn(cells, H.draw(cells, all, rnd), all, rnd);
      if (i >= 1000) sum += H.strongCount(cells);
    }
    return sum / 3000;
  };
  it('settles near twice the threshold, wherever it starts', () => {
    for (const threshold of [5, 10]) for (const strong of [15, 30]) expect(Math.abs(settle({ threshold, strong }) - 2 * threshold)).toBeLessThan(2);
  });
  it('never wakes a silent target', () => {
    expect(settle({ strong: 9 })).toBe(9);
  });
});

describe('neuron', () => {
  const base = { current: 10, wAmpa: 0.2, wGaba: 0.2, wNmda: 0, maxNmda: 0.1, tauAmpa: 5, tauGaba: 10, tauNmda: 100 };
  /** Spikes in the second that starts half a second after one excitatory input. */
  const after = (kind: keyof typeof N.presets, wNmda: number) => {
    const s = { ...base, ...N.presets[kind], wNmda };
    const x = N.rest(s);
    for (let i = 0; i < 5000; i++) N.step(x, { ...s, wNmda: 0 }, 0);
    x.ampa += s.wAmpa;
    let late = 0;
    for (let i = 0; i < 15000; i++) if (N.step(x, s, 0) && i > 5000) late++;
    return late;
  };
  it('keeps a resonator going with NMDA, but not without', () => {
    expect(after('rz', 0)).toBe(0);
    expect(after('rz', 0.05)).toBeGreaterThan(50);
    expect(after('rs', 0.05)).toBe(0);
  });
});
