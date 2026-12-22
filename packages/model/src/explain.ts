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
    out.push(
      history.home
        ? `You said ${said} ${ago}, and the colour has been easing back towards your usual since.`
        : `You said ${said} ${ago}, and the colour holds until you check in again.`,
    );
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
  return out;
}
