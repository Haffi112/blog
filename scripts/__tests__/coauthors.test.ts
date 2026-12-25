import { describe, expect, it } from 'vitest';
import { buildNetwork, layout, sameGiven } from '../../src/lib/coauthors';
import { cascade, groups, neighbours } from '../../src/lab/cascade';

const by = (s: string) => {
  const [last, first = ''] = s.split(', ');
  return { last, first };
};
const paper = (id: string, year: number, ...authors: string[]) => ({ id, title: id, year, authors: authors.map(by) });
const net = buildNetwork([
  paper('a', 2020, 'Einarsson, Hafsteinn', 'Ingimarsdóttir, Inga Jóna', 'Þór, Ari'),
  paper('b', 2022, 'Ingimarsdottir, IJ', 'Thor, Ari', 'others'),
  paper('c', 2021, 'Einarsson, H', 'Einarsson, Hafsteinn Birgir', 'Jónsson, J'),
  paper('d', 2023, 'Einarsson, H', 'Jónsson, Jón', 'Jónsson, Jóhann')
]);
const names = net.people.map((p) => p.name);

describe('co-author network', () => {
  it('joins spellings of one person and keeps the accents', () => {
    expect(names.filter((n) => /Ingimars/.test(n))).toEqual(['Inga Jóna Ingimarsdóttir']);
    expect(names).toContain('Ari Þór');
    expect(net.people.find((p) => p.name === 'Ari Þór')!.papers).toHaveLength(2);
    expect(names).not.toContain('others');
  });

  it('never merges a namesake or an ambiguous initial', () => {
    expect(names).toContain('Hafsteinn Birgir Einarsson');
    // "Jónsson, J" could be either of the other two, so it stays apart.
    expect(names.filter((n) => /Jónsson/.test(n))).toHaveLength(3);
    expect(sameGiven(['anna', 'i'], ['anna', 'helga'])).toBe(false);
  });

  it('puts the owner on every paper, also behind "and others"', () => {
    expect(net.people[0]).toMatchObject({ me: true, papers: [0, 1, 2, 3] });
  });

  it('draws the same picture every time, inside the box', () => {
    const pos = layout(net, 600, 540);
    expect(pos).toEqual(layout(net, 600, 540));
    for (const [x, y] of pos) expect(x > 0 && x < 600 && y > 0 && y < 540).toBe(true);
  });
});

describe('cascade', () => {
  const p = (...people: number[]) => ({ title: '', year: 2020, people });
  // 0 wrote with everyone; without 0, {1,2,3} and {4,5} never met.
  const papers = [p(0, 1, 2), p(0, 2, 3), p(0, 1, 3), p(0, 4, 5)];

  it('spreads to those with enough reached co-authors', () => {
    const near = neighbours(papers, 6, 2020, false);
    expect(cascade(near, [1, 2], 2)).toEqual([[1, 2], [3]]);
    expect(cascade(near, [1, 2], 3)).toEqual([[1, 2]]);
    expect(groups(near, [1, 2, 3, 4, 5])).toBe(2);
  });

  it('needing two with the owner is needing one without', () => {
    const reach = (me: boolean, seeds: number[], r: number) =>
      cascade(neighbours(papers, 6, 2020, me), seeds, r).flat().filter(Boolean).sort();
    expect(reach(true, [0, 1], 2)).toEqual(reach(false, [1], 1));
  });
});
