/**
 * Mazes as in MazeEval (arXiv:2507.20395): a depth-first search carves an
 * n × n grid, so there is exactly one route between any two cells. x grows
 * to the east and y to the south; the start is (0, 0), the goal (n-1, n-1).
 */
export const DIRS = ['north', 'south', 'east', 'west'] as const;
export type Dir = (typeof DIRS)[number];
export type Cell = readonly [x: number, y: number];

const STEP: Record<Dir, Cell> = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
const BACK: Record<Dir, Dir> = { north: 'south', south: 'north', east: 'west', west: 'east' };

export interface Maze {
  n: number;
  /** Open directions of each cell, indexed y * n + x. */
  open: ReadonlySet<Dir>[];
}

/** Small seeded generator (mulberry32), so a date always gives the same maze. */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const move = ([x, y]: Cell, d: Dir): Cell => [x + STEP[d][0], y + STEP[d][1]];
const inside = (n: number, [x, y]: Cell) => x >= 0 && y >= 0 && x < n && y < n;
const at = (m: { n: number }, [x, y]: Cell) => y * m.n + x;

export function makeMaze(n: number, seed: number): Maze {
  const rnd = random(seed);
  const open = Array.from({ length: n * n }, () => new Set<Dir>());
  const seen = new Set([0]);
  const stack: Cell[] = [[0, 0]];
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const ways = DIRS.filter((d) => inside(n, move(cell, d)) && !seen.has(at({ n }, move(cell, d))));
    if (!ways.length) {
      stack.pop();
      continue;
    }
    const d = ways[Math.floor(rnd() * ways.length)];
    const next = move(cell, d);
    open[at({ n }, cell)].add(d);
    open[at({ n }, next)].add(BACK[d]);
    seen.add(at({ n }, next));
    stack.push(next);
  }
  return { n, open };
}

export const canMove = (m: Maze, c: Cell, d: Dir) => m.open[at(m, c)].has(d);

/** How many cells one can walk in a direction before hitting a wall. */
export function sight(m: Maze, c: Cell, d: Dir): number {
  let steps = 0;
  while (canMove(m, c, d)) {
    c = move(c, d);
    steps++;
  }
  return steps;
}

/** The route from start to goal, both included. */
export function solve(m: Maze): Cell[] {
  const goal = m.n * m.n - 1;
  const walk = (c: Cell, from?: Dir): Cell[] | undefined => {
    if (at(m, c) === goal) return [c];
    for (const d of m.open[at(m, c)]) {
      if (d === from) continue;
      const rest = walk(move(c, d), BACK[d]);
      if (rest) return [c, ...rest];
    }
  };
  return walk([0, 0])!;
}

/** Seed of the day's maze. The date is UTC, which is Icelandic time all year. */
export const dailySeed = (now: Date) => Number(now.toISOString().slice(0, 10).replaceAll('-', ''));
