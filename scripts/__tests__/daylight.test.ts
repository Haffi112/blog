import { describe, expect, it } from 'vitest';
import { daylightYear } from '../../src/lib/daylight';

describe('daylight in Reykjavík', () => {
  const year = daylightYear();
  const near = (day: number, hours: number, minutes: number) =>
    expect(Math.abs(year[day] - (hours * 60 + minutes))).toBeLessThanOrEqual(6);

  it('matches the almanac at the solstices', () => {
    near(354, 4, 7); // 21 December
    near(171, 21, 8); // 20 June
  });
  it('is shortest and longest at the solstices', () => {
    expect(Math.abs(year.indexOf(Math.min(...year)) - 354)).toBeLessThanOrEqual(2);
    expect(Math.abs(year.indexOf(Math.max(...year)) - 171)).toBeLessThanOrEqual(2);
  });
  it('is a little over twelve hours at the equinox', () => near(78, 12, 12));
});
