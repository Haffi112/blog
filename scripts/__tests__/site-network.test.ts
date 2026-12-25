import { describe, expect, it } from 'vitest';
import { neighbours, route, spread } from '../../src/lab/site/spread';
import { place } from '../../src/lib/layout3d';

//  0 – 1 – 2 – 3 – 0 is a square, 4 hangs on 2, and 5 – 6 stand apart.
const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [0, 3], [2, 4], [5, 6]];
const near = neighbours(7, edges);

describe('the site network', () => {
  it('lights a node with two lit neighbours, and a leaf after its only one', () => {
    expect(spread(near, [0])).toEqual([]);
    expect(spread(near, [1, 3]).map((r) => r.sort())).toEqual([[0, 2], [4]]);
  });
  it('ends the same whatever order things were read in', () => {
    const end = (...reads: number[]) => {
      const lit = new Set<number>();
      for (const i of reads) {
        lit.add(i);
        spread(near, lit).flat().forEach((k) => lit.add(k));
      }
      return [...lit].sort();
    };
    expect(end(4, 0, 1)).toEqual(end(1, 4, 0));
  });
  it('finds the shortest way, and jumps when there is none', () => {
    expect(route(near, 0, 4)).toHaveLength(4);
    expect(route(near, 0, 0)).toEqual([0]);
    expect(route(near, 0, 6)).toEqual([6]);
  });
  it('gives the same network the same shape, with nobody on top of another', () => {
    const at = place(7, edges);
    expect(place(7, edges)).toEqual(at);
    for (let i = 0; i < 7; i++) for (let j = 0; j < i; j++) expect(Math.hypot(...[0, 1, 2].map((k) => at[i * 3 + k] - at[j * 3 + k]))).toBeGreaterThan(0.3);
  });
});
