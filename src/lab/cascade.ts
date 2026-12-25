/** Bootstrap percolation on the co-author network: the rules, without the drawing. */
export interface Paper {
  title: string;
  year: number;
  people: number[];
}

/** Who has written with whom, counting papers up to `year`, optionally without person 0. */
export function neighbours(papers: Paper[], size: number, year: number, withMe: boolean): Set<number>[] {
  const near = Array.from({ length: size }, () => new Set<number>());
  for (const p of papers) {
    if (p.year > year) continue;
    for (const a of p.people) for (const b of p.people) if (a !== b && (withMe || (a && b))) near[a].add(b);
  }
  return near;
}

/** The people reached in each round; round 0 is the starters. */
export function cascade(near: Set<number>[], seeds: number[], threshold: number): number[][] {
  const reached = new Set(seeds);
  const rounds = [[...seeds]];
  for (;;) {
    const next = near.flatMap((s, i) =>
      !reached.has(i) && [...s].filter((x) => reached.has(x)).length >= threshold ? [i] : []
    );
    if (!next.length) return rounds;
    next.forEach((i) => reached.add(i));
    rounds.push(next);
  }
}

/** Number of separate groups among `present`. */
export function groups(near: Set<number>[], present: number[]): number {
  const seen = new Set<number>();
  let count = 0;
  for (const start of present) {
    if (seen.has(start)) continue;
    count++;
    const queue = [start];
    seen.add(start);
    for (const c of queue)
      for (const o of near[c])
        if (!seen.has(o)) {
          seen.add(o);
          queue.push(o);
        }
  }
  return count;
}
