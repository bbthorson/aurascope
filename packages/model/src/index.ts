/**
 * How Aurascope tracks mood. The method, its evidence and its limits are in
 * docs/model.md; this package is that document as code.
 */
export { METHOD_VERSION, DAYS, WEEKS, TAP_STRENGTH } from './constants';
export { type Day, addDays, daysBetween } from './day';
export {
  type MoodName,
  type Point,
  MOODS,
  NEUTRAL,
  angleOf,
  distance,
  moodPoint,
  nearestMood,
  pointAt,
  strengthOf,
} from './mood';
export { type Checkin, record } from './checkins';
export { suggestHome, suggestNewHome } from './home';
export { type Reference, type Signal, type SignalDay, SIGNALS, buildReference } from './strain';
export { type History, type PaintedDay, type PaintedWeek, type Painting, paint } from './painting';
export { explain } from './explain';
