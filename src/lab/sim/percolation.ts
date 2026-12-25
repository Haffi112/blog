/**
 * Synchronous bootstrap percolation with inhibition on a random graph.
 *
 * Every pair of vertices is joined with the same probability, chosen so that
 * a vertex has `degree` excitatory neighbours on average. A few vertices
 * start active. In each round the newly active ones send +1 (excitatory) or
 * -1 (inhibitory) to their neighbours, and a vertex whose total reaches the
 * threshold becomes active and stays so.
 */
export interface Settings {
  plus: number;
  minus: number;
  degree: number;
  threshold: number;
  /** Probability that a vertex is active from the start. */
  start: number;
}
export interface Graph {
  signs: Int8Array;
  near: number[][];
  edges: [number, number][];
}
export interface Run {
  /** Signal total of each vertex, capped at the threshold. */
  total: Float64Array;
  /** Round in which the vertex became active, -1 if it has not. */
  since: Int16Array;
  /** The vertices that will send in the next round. */
  fresh: number[];
  round: number;
}

export function makeGraph(s: Settings, rnd: () => number = Math.random): Graph {
  const n = s.plus + s.minus;
  const p = Math.min(1, s.degree / s.plus);
  const near: number[][] = Array.from({ length: n }, () => []);
  const edges: [number, number][] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (rnd() < p) {
        edges.push([i, j]);
        near[i].push(j);
        near[j].push(i);
      }
  return { signs: Int8Array.from({ length: n }, (_, i) => (i < s.plus ? 1 : -1)), near, edges };
}

export function begin(g: Graph, s: Settings, rnd: () => number = Math.random): Run {
  const n = g.signs.length;
  const run: Run = { total: new Float64Array(n), since: new Int16Array(n).fill(-1), fresh: [], round: 0 };
  for (let i = 0; i < n; i++) if (rnd() < s.start) activate(run, i, s.threshold);
  return run;
}

/** Make a vertex active by hand, as part of the starting set. */
export function activate(run: Run, i: number, threshold: number) {
  if (run.since[i] >= 0) return;
  run.total[i] = threshold;
  run.since[i] = run.round;
  run.fresh.push(i);
}

/** One round. Returns the edges a signal travelled along. */
export function step(g: Graph, run: Run, threshold: number): [from: number, to: number][] {
  const sent: [number, number][] = [];
  const gain = new Map<number, number>();
  for (const from of run.fresh)
    for (const to of g.near[from])
      if (run.since[to] < 0) {
        sent.push([from, to]);
        gain.set(to, (gain.get(to) ?? 0) + g.signs[from]);
      }
  run.round++;
  run.fresh = [];
  for (const [i, by] of gain) {
    run.total[i] = Math.min(threshold, run.total[i] + by);
    if (run.total[i] >= threshold) {
      run.since[i] = run.round;
      run.fresh.push(i);
    }
  }
  return sent;
}

export const activeCount = (run: Run) => run.since.reduce((n, r) => n + (r >= 0 ? 1 : 0), 0);

/** Share of vertices active in the end, on a fresh graph. */
export function outcome(s: Settings, rnd: () => number = Math.random): number {
  const g = makeGraph(s, rnd);
  const run = begin(g, s, rnd);
  while (run.fresh.length) step(g, run, s.threshold);
  return activeCount(run) / g.signs.length;
}
