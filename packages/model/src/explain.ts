import { STRAIN_AWAY } from './constants';
import { type Day, daysBetween } from './day';
import { nearestMood } from './mood';
import { type History, paint, strains } from './painting';
import { SIGNALS } from './strain';

/** Below this, a part of the painting is too slight to need explaining. */
const NOTICEABLE = 0.35;

/**
 * Why the painting looks as it does, in plain sentences, one per thing worth
 * noticing. Built from the same painting that is drawn, so the two cannot
 * disagree. It describes and never judges: rough is not bad, even is not good.
 */
export function explain(history: History, today: Day): string[] {
  const painting = paint(history, today);
  const last = history.checkins
    .filter((c) => daysBetween(c.day, today) >= 0)
    .reduce<History['checkins'][number] | undefined>((l, c) => (!l || daysBetween(l.day, c.day) > 0 ? c : l), undefined);
  if (!last) return ['Nothing is painted yet, because you have not checked in.'];

  const out: string[] = [];
  const said = nearestMood(last.mood);
  const since = daysBetween(last.day, today);
  if (since === 0) {
    out.push(`The centre is ${said}, because that is what you said today.`);
  } else {
    const ago = since === 1 ? 'yesterday' : `${since} days ago`;
    out.push(`You said ${said} ${ago}, and the colour holds, fading, until you check in again.`);
    const s = strains(history, today).find((x) => x.day === today);
    if (s && Math.abs(s.value) > STRAIN_AWAY) {
      const { signal, above } = s.driver;
      out.push(`The centre is fainter because your ${SIGNALS[signal].label} is ${above ? 'above' : 'below'} your usual today.`);
    } else if (painting.days[0].confidence <= 0.5) {
      out.push('The centre is faint because it has been a while since you checked in.');
    }
  }

  if (history.home && painting.tilt >= NOTICEABLE) {
    out.push(`It tilts because now is a long way from your usual, ${nearestMood(history.home)}.`);
  }

  const week = painting.weeks[0];
  if (week.roughness !== null && week.roughness >= NOTICEABLE) {
    out.push(
      week.from === 'taps'
        ? 'The last week is rough because your answers moved around from day to day.'
        : 'The last week is rough because your sleep, heart or calendar moved around from day to day.',
    );
  }

  // Further out. Only what can be seen: a thin ring, a rough one, and where it all starts.
  const known = painting.days.filter((d) => d.mood).length;
  const thin = painting.days.map((d, i) => (i > since && i < known && d.confidence < 0.5 ? Math.floor(i / 7) : -1));
  const gap = span(thin.filter((w) => w >= 0));
  if (gap) out.push(`It is thin ${gap} back, because you did not check in then.`);
  const rough = span(painting.weeks.flatMap((w, i) => (i && (w.roughness ?? 0) >= NOTICEABLE ? [i] : [])));
  if (rough) out.push(`It is rough ${rough} back, because those days moved around.`);
  if (known >= 7 && known < painting.days.length) {
    out.push(`It reaches back ${known - 1} days, to when you started. Beyond that is bare.`);
  }
  return out;
}

/** Weeks in words, or null for none. Two separate stretches are given as the weeks they are. */
function span(weeks: number[]): string | null {
  const all = [...new Set(weeks)].map((w) => Math.max(1, w));
  if (!all.length) return null;
  const runs: [number, number][] = [];
  for (const w of new Set(all)) {
    const last = runs[runs.length - 1];
    if (last && w === last[1] + 1) last[1] = w;
    else runs.push([w, w]);
  }
  const words = runs.map(([a, b]) => (a === b ? `${a}` : `${a} to ${b}`));
  const list = words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0];
  return `about ${list} week${list === '1' ? '' : 's'}`;
}
