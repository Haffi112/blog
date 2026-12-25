/** Daylight in Reykjavík, for the percolation field's seasons. */

const LATITUDE = 64.1466;
/** Sunrise and sunset are when the sun's upper edge meets the horizon, refraction included. */
const HORIZON = -0.833;
const RAD = Math.PI / 180;

/** Minutes from sunrise to sunset. `day` counts from 0 on 1 January, in a year of 365 days. */
export function daylightMinutes(day: number): number {
  const longitude = 280.46 + 0.98565 * (day + 0.5);
  const anomaly = (357.53 + 0.9856 * (day + 0.5)) * RAD;
  const ecliptic = (longitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const declination = Math.asin(Math.sin(23.44 * RAD) * Math.sin(ecliptic));
  const cosHour =
    (Math.sin(HORIZON * RAD) - Math.sin(LATITUDE * RAD) * Math.sin(declination)) /
    (Math.cos(LATITUDE * RAD) * Math.cos(declination));
  return Math.round((Math.acos(cosHour) / RAD) * 8);
}

/** One value for each day of the year. */
export const daylightYear = (): number[] => Array.from({ length: 365 }, (_, day) => daylightMinutes(day));
