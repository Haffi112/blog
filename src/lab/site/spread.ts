/** How reading spreads through the site's network. Pure, so it can be tested. */

export const neighbours = (n: number, edges: [number, number][]) => {
  const near: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    near[a].push(b);
    near[b].push(a);
  }
  return near;
};

/** Lit neighbours a node needs; a node with a single neighbour follows it. */
export const needs = (degree: number) => Math.min(2, degree);

/**
 * Everything that lights up by itself, given what is already lit, one array
 * per round. The order things were read in makes no difference to the end.
 */
export function spread(near: number[][], lit: Iterable<number>): number[][] {
  const on = new Set(lit);
  const rounds: number[][] = [];
  let front = [...on];
  while (front.length) {
    const next = new Set<number>();
    for (const i of front)
      for (const j of near[i]) if (!on.has(j) && near[j].filter((k) => on.has(k)).length >= needs(near[j].length)) next.add(j);
    front = [...next];
    front.forEach((i) => on.add(i));
    if (front.length) rounds.push(front);
  }
  return rounds;
}

/** The shortest way from a to b, both included. */
export function route(near: number[][], a: number, b: number): number[] {
  const from = new Map([[a, a]]);
  const queue = [a];
  for (const i of queue) {
    if (i === b) break;
    for (const j of near[i])
      if (!from.has(j)) {
        from.set(j, i);
        queue.push(j);
      }
  }
  if (!from.has(b)) return [b];
  const way = [b];
  while (way[0] !== a) way.unshift(from.get(way[0])!);
  return way;
}
