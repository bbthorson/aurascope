/**
 * Onboarding state, on the device.
 *
 * This exists for docs/onboarding.md open #6: "the OAuth round trip will eat
 * the tuning if we let it." The redirect leaves our origin, and a tuned aura
 * held only in React state does not survive it — the flow would destroy its own
 * value at the last step. So the tuning is written down as it is made, beside
 * where the PKCE state will live.
 *
 * sessionStorage rather than localStorage: this is one sitting's work, not a
 * profile. It is never sent anywhere — the reading is recomputed from public
 * data, and the declared axes go to the person's own repo or nowhere.
 */

import { AXES, type Axes } from '../../shared/aura/need';

const KEY = 'aurascope.onboarding.v1';

export type OnboardingStep = 'handle' | 'reading' | 'tune' | 'ask';

export type OnboardingDraft = {
  /** What was typed into the one field. */
  actor?: string;
  /** Only the axes the person actually moved. Absent is not zero. */
  declared?: Partial<Axes>;
  /** Which card in the hand the person was viewing. */
  step?: OnboardingStep;
};

export function loadDraft(): OnboardingDraft {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const { actor, declared, step } = parsed as OnboardingDraft;
    const draft: OnboardingDraft = {};
    if (typeof actor === 'string') draft.actor = actor;
    if (step && ['handle', 'reading', 'tune', 'ask'].includes(step)) {
      draft.step = step;
    }
    if (declared && typeof declared === 'object') {
      const clean: Partial<Axes> = {};
      for (const axis of AXES) {
        const n = declared[axis];
        if (typeof n === 'number' && Number.isFinite(n)) clean[axis] = n;
      }
      if (Object.keys(clean).length > 0) draft.declared = clean;
    }
    return draft;
  } catch {
    // Private mode, a disabled store, a half-written value. None of it is worth
    // an error state: onboarding simply starts from the field again.
    return {};
  }
}

export function saveDraft(draft: OnboardingDraft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    /* nothing here is worth failing over */
  }
}

export function clearDraft(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* as above */
  }
}
