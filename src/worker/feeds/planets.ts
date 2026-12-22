export type PlanetKey = 'mars' | 'venus' | 'mercury' | 'moon' | 'saturn';

/** How much of each planet a feed sends. */
export type PlanetWeights = Record<PlanetKey, number>;

export const ZODIAC_VECTORS: Record<string, PlanetWeights> = {
  aries:       { mars: 0.6, venus: 0.1, mercury: 0.1, moon: 0.1, saturn: 0.1 },
  taurus:      { mars: 0.1, venus: 0.6, mercury: 0.1, moon: 0.1, saturn: 0.1 },
  gemini:      { mars: 0.1, venus: 0.1, mercury: 0.6, moon: 0.1, saturn: 0.1 },
  cancer:      { mars: 0.1, venus: 0.1, mercury: 0.1, moon: 0.6, saturn: 0.1 },
  leo:         { mars: 0.3, venus: 0.35, mercury: 0.1, moon: 0.1, saturn: 0.15 },
  virgo:       { mars: 0.1, venus: 0.1, mercury: 0.35, moon: 0.1, saturn: 0.35 },
  libra:       { mars: 0.1, venus: 0.55, mercury: 0.15, moon: 0.1, saturn: 0.1 },
  scorpio:     { mars: 0.3, venus: 0.1, mercury: 0.1, moon: 0.35, saturn: 0.15 },
  sagittarius: { mars: 0.3, venus: 0.1, mercury: 0.35, moon: 0.1, saturn: 0.15 },
  capricorn:   { mars: 0.1, venus: 0.1, mercury: 0.1, moon: 0.1, saturn: 0.6 },
  aquarius:    { mars: 0.1, venus: 0.1, mercury: 0.35, moon: 0.1, saturn: 0.35 },
  pisces:      { mars: 0.1, venus: 0.25, mercury: 0.1, moon: 0.4, saturn: 0.15 },
};

export const DEFAULT_VECTOR: PlanetWeights = {
  mars: 0.2, venus: 0.2, mercury: 0.2, moon: 0.2, saturn: 0.2,
};

export const ALL_FEED_IDS = [...Object.keys(ZODIAC_VECTORS), 'my-aura'];
