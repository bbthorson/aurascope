/**
 * The person's check-ins, on this device and nowhere else.
 *
 * localStorage, not sessionStorage: a wallpaper that builds up over days has to
 * survive closing the tab. It is never sent anywhere. Everything is read
 * defensively, because a private window, a disabled store or a half-written
 * value must never be an error: the page simply starts from the beginning.
 *
 * One tap on how someone is, once a day. Days are local calendar dates. What they
 * mean is `@aurascope/model`'s business (docs/model.md), reached through `taps.ts`.
 */

import { CARDS, type CardId } from '@aurascope/brand';

export type Checkin = {
  /** Local calendar day, `YYYY-MM-DD`. */
  day: string;
  /** The mood's angle on the wheel, degrees. */
  angle: number;
};

export const MAX_CHECKINS = 400;

const dayNumber = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);

const norm = (a: number) => ((a % 360) + 360) % 360;

/** Add today's answer. A second answer on the same day replaces the first. */
export function record(list: readonly Checkin[], day: string, angle: number): Checkin[] {
  const next = [...list.filter((c) => c.day !== day), { day, angle: norm(angle) }];
  next.sort((a, b) => dayNumber(a.day) - dayNumber(b.day));
  return next.slice(-MAX_CHECKINS);
}

const KEY = 'aurascope.checkins.v1';

export type Saved = { checkins: Checkin[]; card: CardId };

const EMPTY = (): Saved => ({ checkins: [], card: 'classical' });

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function loadSaved(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY();
    const parsed = JSON.parse(raw) as { checkins?: unknown; card?: unknown };
    const checkins = Array.isArray(parsed.checkins)
      ? parsed.checkins
          .filter(
            (c): c is Checkin =>
              !!c && isDay((c as Checkin).day) && Number.isFinite((c as Checkin).angle),
          )
          .slice(-MAX_CHECKINS)
      : [];
    const card = CARDS.find((c) => c.id === parsed.card)?.id ?? 'classical';
    return { checkins, card };
  } catch {
    return EMPTY();
  }
}

export function save(saved: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* a full or blocked store is not worth failing over */
  }
}

export function clearSaved(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* as above */
  }
}

/** Today as the person's own calendar date, not UTC. */
export function today(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
