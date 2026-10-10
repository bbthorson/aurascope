import { AstroTime, EclipticLongitude, Body, SiderealTime } from 'astronomy-engine';

export type NatalChart = {
  sun: { sign: string; element: string; longitude: number };
  moon: { sign: string; element: string; longitude: number };
  mercury: { sign: string; element: string; longitude: number };
  venus: { sign: string; element: string; longitude: number };
  mars: { sign: string; element: string; longitude: number };
  saturn: { sign: string; element: string; longitude: number };
};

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

export function getElementFromSign(sign: string): string {
  if (['Aries', 'Leo', 'Sagittarius'].includes(sign)) return 'Fire';
  if (['Taurus', 'Virgo', 'Capricorn'].includes(sign)) return 'Earth';
  if (['Gemini', 'Libra', 'Aquarius'].includes(sign)) return 'Air';
  return 'Water';
}

export async function getCoordinates(location: string): Promise<{ lat: number; lon: number }> {
  if (!location || !location.trim()) {
    return { lat: 40.7128, lon: -74.0060 }; // NYC fallback
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}&limit=1`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'AurascopesApp/1.0',
      },
    });
    const data = (await res.json()) as Array<{ lat: string; lon: string }>;
    if (data && data[0]) {
      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon),
      };
    }
  } catch (err) {
    console.warn('Geocoding failed, using NYC fallback coordinates:', err);
  }

  return { lat: 40.7128, lon: -74.0060 };
}

export function calculateNatalChart(
  birthDate: string,
  birthTime: string,
  // Latitude is not used for ecliptic longitudes — only the timezone
  // approximation from longitude is. Kept in the signature because the
  // ascendant and house cusps need it, and rising signs are on the roadmap.
  _lat: number,
  lon: number
): NatalChart {
  // Approximate timezone offset from longitude (15 degrees = 1 hour)
  const offsetHours = Math.round(lon / 15.0);

  // Parse birth Date and Time (defaulting to noon if empty)
  const [year, month, day] = birthDate.split('-').map(Number);
  const [hours, minutes] = (birthTime || '12:00').split(':').map(Number);

  // Create Date object in local time context
  const localDate = new Date(Date.UTC(year, month - 1, day, hours, minutes));

  // Convert to UTC time based on approximated offset
  const utcTimeMs = localDate.getTime() - offsetHours * 60 * 60 * 1000;
  const utcDate = new Date(utcTimeMs);

  // Create AstroTime object
  const time = new AstroTime(utcDate);

  // Calculate planetary ecliptic longitudes
  const sunLon = (EclipticLongitude(Body.Earth, time) + 180) % 360;
  const moonLon = EclipticLongitude(Body.Moon, time);
  const mercuryLon = EclipticLongitude(Body.Mercury, time);
  const venusLon = EclipticLongitude(Body.Venus, time);
  const marsLon = EclipticLongitude(Body.Mars, time);
  const saturnLon = EclipticLongitude(Body.Saturn, time);

  const getPlanetDetails = (lon: number) => {
    const sign = getZodiacSignFromDegrees(lon);
    const element = getElementFromSign(sign);
    return { sign, element, longitude: lon };
  };

  return {
    sun: getPlanetDetails(sunLon),
    moon: getPlanetDetails(moonLon),
    mercury: getPlanetDetails(mercuryLon),
    venus: getPlanetDetails(venusLon),
    mars: getPlanetDetails(marsLon),
    saturn: getPlanetDetails(saturnLon),
  };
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
