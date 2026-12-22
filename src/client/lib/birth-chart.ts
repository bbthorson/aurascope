/**
 * Sun, moon and rising signs from a birth date, time and place, by real
 * ephemeris. The chart only picks starting colours (`sign-palette.ts`).
 */

import { AstroTime, EclipticLongitude, Body, SiderealTime } from 'astronomy-engine';

const ZODIAC_SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
];

export function getZodiacSignFromDegrees(deg: number): string {
  // Clamp degrees to [0, 360)
  const normalizedDeg = ((deg % 360) + 360) % 360;
  const index = Math.floor(normalizedDeg / 30);
  return ZODIAC_SIGNS[index] || 'Aries';
}

/**
 * The UTC instant of a wall-clock time in an IANA timezone, so a birth time is
 * read in the zone it was lived in, daylight saving included, rather than
 * guessed from longitude. Uses the platform's own timezone database.
 */
export function zonedTimeToUtc(date: string, time: string, timeZone: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = (time || '12:00').split(':').map(Number);
  const wall = Date.UTC(year, month - 1, day, hours, minutes);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  // How far the zone's wall clock is from UTC at a given instant.
  const offsetAt = (ms: number) => {
    const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - ms;
  };
  // Twice, so an instant either side of a daylight-saving change settles.
  let utc = wall - offsetAt(wall);
  utc = wall - offsetAt(utc);
  return new Date(utc);
}

/** Ecliptic longitude, 0–360°, rising on the eastern horizon at an instant and place. */
export function ascendant(utc: Date, lat: number, lon: number): number {
  const rad = Math.PI / 180;
  const ramc = (((SiderealTime(new AstroTime(utc)) * 15 + lon) % 360) + 360) % 360;
  const e = 23.4393 * rad;
  const asc =
    Math.atan2(
      Math.cos(ramc * rad),
      -(Math.sin(ramc * rad) * Math.cos(e) + Math.tan(lat * rad) * Math.sin(e)),
    ) / rad;
  return ((asc % 360) + 360) % 360;
}

/** Sun sign from a date alone, read at noon UTC. */
export function sunSign(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const time = new AstroTime(new Date(Date.UTC(year, month - 1, day, 12)));
  return getZodiacSignFromDegrees((EclipticLongitude(Body.Earth, time) + 180) % 360);
}

/** Moon and rising signs, from a birth time read in the birthplace's timezone. */
export function moonAndRising(
  date: string,
  time: string,
  place: { lat: number; lon: number; timeZone: string },
): { moon: string; rising: string } {
  const utc = zonedTimeToUtc(date, time, place.timeZone);
  return {
    moon: getZodiacSignFromDegrees(EclipticLongitude(Body.Moon, new AstroTime(utc))),
    rising: getZodiacSignFromDegrees(ascendant(utc, place.lat, place.lon)),
  };
}
