import { describe, expect, it } from 'vitest';
import { canMove, dailySeed, DIRS, makeMaze, move, sight, solve } from '../../src/lab/maze';

describe('mazes', () => {
  it.each([5, 7, 9])('%i × %i: every cell reachable, by one route only', (n) => {
    for (let seed = 0; seed < 200; seed++) {
      const m = makeMaze(n, seed);
      // A connected graph on n² cells with n² - 1 passages is a tree.
      expect(m.open.reduce((sum, s) => sum + s.size, 0) / 2).toBe(n * n - 1);
      const seen = new Set(['0,0']);
      const queue: (readonly [number, number])[] = [[0, 0]];
      for (const c of queue)
        for (const d of DIRS)
          if (canMove(m, c, d) && !seen.has(String(move(c, d)))) {
            seen.add(String(move(c, d)));
            queue.push(move(c, d));
          }
      expect(seen.size).toBe(n * n);

      const path = solve(m);
      expect([path[0], path.at(-1)]).toEqual([[0, 0], [n - 1, n - 1]]);
      path.slice(1).forEach((c, i) => {
        expect(DIRS.some((d) => canMove(m, path[i], d) && String(move(path[i], d)) === String(c))).toBe(true);
      });
      // Few enough steps to be solvable within the paper's budget.
      expect(path.length - 1).toBeLessThan(3 * n * n);
    }
  });

  it('sees as far as one can walk, and no further', () => {
    const m = makeMaze(9, 3);
    for (const d of DIRS) {
      let c: readonly [number, number] = [4, 4];
      const far = sight(m, c, d);
      for (let i = 0; i < far; i++) {
        expect(canMove(m, c, d)).toBe(true);
        c = move(c, d);
      }
      expect(canMove(m, c, d)).toBe(false);
    }
  });

  it('is the same for everyone on the same day', () => {
    const day = dailySeed(new Date('2026-12-25T23:59:00Z'));
    expect(day).toBe(20261225);
    expect(makeMaze(7, day)).toEqual(makeMaze(7, dailySeed(new Date('2026-12-25T00:00:00Z'))));
    expect(makeMaze(7, day)).not.toEqual(makeMaze(7, day + 1));
  });
});
