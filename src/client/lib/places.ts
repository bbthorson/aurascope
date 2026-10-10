/**
 * Birthplace lookup, for the moon and rising signs.
 *
 * Open-Meteo's geocoder: free, keyless, CORS-enabled, and it returns the IANA
 * timezone with each place, which is what reading a birth time correctly needs
 * (a longitude only gives a guess that ignores daylight saving and borders).
 *
 * Only the typed place name leaves the page. Nothing is stored.
 */

export type Place = {
  name: string;
  /** Region and country, to tell two Springfields apart. */
  detail: string;
  lat: number;
  lon: number;
  timeZone: string;
};

type OpenMeteoResult = {
  name: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  country?: string;
  admin1?: string;
};

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', q);
  url.searchParams.set('count', '5');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`geocoding ${res.status}`);
  const body = (await res.json()) as { results?: OpenMeteoResult[] };
  return (body.results ?? [])
    .filter((r) => r.timezone)
    .map((r) => ({
      name: r.name,
      detail: [r.admin1, r.country].filter(Boolean).join(', '),
      lat: r.latitude,
      lon: r.longitude,
      timeZone: r.timezone as string,
    }));
}
