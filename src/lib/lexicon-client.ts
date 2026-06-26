import { Agent } from '@atproto/api';
import { TID } from '@atproto/common-web';
import type { VibeVector, Post, VocabularyTerm } from '@/types';

// Collection names matching our Lexicon schemas
const COLLECTIONS = {
  vibeVector: 'cards.scope.aura.vibeVector',
  horoscope: 'cards.scope.aura.horoscope',
  grimoire: 'cards.scope.aura.grimoire',
  vocabulary: 'cards.scope.aura.vocabulary',
  classification: 'cards.scope.aura.classification',
} as const;

// --- Vocabulary ---

export async function writeVocabulary(agent: Agent, terms: VocabularyTerm[]): Promise<void> {
  const did = agent.did;
  if (!did) throw new Error('Agent not authenticated');

  await agent.com.atproto.repo.putRecord({
    repo: did,
    collection: COLLECTIONS.vocabulary,
    rkey: 'self',
    record: {
      $type: COLLECTIONS.vocabulary,
      terms: terms.map(t => ({
        term: t.term,
        weight: t.weight,
        ...(t.planet && { planet: t.planet }),
      })),
      updatedAt: new Date().toISOString(),
    },
  });
}

export async function readVocabulary(agent: Agent, did: string): Promise<VocabularyTerm[] | null> {
  try {
    const { data } = await agent.com.atproto.repo.getRecord({
      repo: did,
      collection: COLLECTIONS.vocabulary,
      rkey: 'self',
    });
    const val = data.value as Record<string, unknown>;
    const terms = val.terms as Array<{ term: string; weight: number; planet?: 'Mars' | 'Venus' | 'Mercury' | 'Moon' | 'Saturn' }>;
    return terms.map(t => ({
      term: t.term,
      weight: t.weight,
      planet: t.planet,
    }));
  } catch {
    return null;
  }
}

// --- Vibe Vector ---

export async function writeVibeVector(agent: Agent, vibe: VibeVector): Promise<void> {
  const did = agent.did;
  if (!did) throw new Error('Agent not authenticated');

  await agent.com.atproto.repo.putRecord({
    repo: did,
    collection: COLLECTIONS.vibeVector,
    rkey: 'self',
    record: {
      $type: COLLECTIONS.vibeVector,
      mars: vibe.mars,
      venus: vibe.venus,
      mercury: vibe.mercury,
      moon: vibe.moon,
      saturn: vibe.saturn,
      calibratedAt: new Date().toISOString(),
    },
  });
}

export async function readVibeVector(agent: Agent, did: string): Promise<VibeVector | null> {
  try {
    const { data } = await agent.com.atproto.repo.getRecord({
      repo: did,
      collection: COLLECTIONS.vibeVector,
      rkey: 'self',
    });
    const val = data.value as Record<string, unknown>;
    return {
      mars: val.mars as number,
      venus: val.venus as number,
      mercury: val.mercury as number,
      moon: val.moon as number,
      saturn: val.saturn as number,
    };
  } catch {
    return null;
  }
}

// --- Horoscope ---

export type HoroscopeEntry = {
  rkey: string;
  horoscope: string;
  theme: string;
  vibeSnapshot?: VibeVector;
  createdAt: string;
};

export async function writeHoroscope(
  agent: Agent,
  horoscope: { horoscope: string; theme: string },
  vibe?: VibeVector
): Promise<void> {
  const did = agent.did;
  if (!did) throw new Error('Agent not authenticated');

  await agent.com.atproto.repo.createRecord({
    repo: did,
    collection: COLLECTIONS.horoscope,
    rkey: TID.nextStr(),
    record: {
      $type: COLLECTIONS.horoscope,
      horoscope: horoscope.horoscope,
      theme: horoscope.theme,
      ...(vibe && { vibeSnapshot: vibe }),
      createdAt: new Date().toISOString(),
    },
  });
}

export async function readTodayHoroscope(agent: Agent, did: string): Promise<HoroscopeEntry | null> {
  try {
    const { data } = await agent.com.atproto.repo.listRecords({
      repo: did,
      collection: COLLECTIONS.horoscope,
      limit: 5,
      reverse: true,
    });

    const today = new Date().toISOString().split('T')[0];
    for (const record of data.records) {
      const val = record.value as Record<string, unknown>;
      const createdAt = val.createdAt as string;
      if (createdAt?.startsWith(today)) {
        return {
          rkey: record.uri.split('/').pop()!,
          horoscope: val.horoscope as string,
          theme: val.theme as string,
          vibeSnapshot: val.vibeSnapshot as VibeVector | undefined,
          createdAt,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function listHoroscopes(agent: Agent, did: string, limit = 10): Promise<HoroscopeEntry[]> {
  try {
    const { data } = await agent.com.atproto.repo.listRecords({
      repo: did,
      collection: COLLECTIONS.horoscope,
      limit,
      reverse: true,
    });

    return data.records.map(record => {
      const val = record.value as Record<string, unknown>;
      return {
        rkey: record.uri.split('/').pop()!,
        horoscope: val.horoscope as string,
        theme: val.theme as string,
        vibeSnapshot: val.vibeSnapshot as VibeVector | undefined,
        createdAt: val.createdAt as string,
      };
    });
  } catch {
    return [];
  }
}

// --- Grimoire ---

export type GrimoireEntry = {
  rkey: string;
  postUri: string;
  planetLabel: string;
  vibeScore?: number;
  resonanceExplanation?: string;
  savedAt: string;
};

export async function saveToGrimoire(agent: Agent, post: Post): Promise<void> {
  const did = agent.did;
  if (!did) throw new Error('Agent not authenticated');

  await agent.com.atproto.repo.createRecord({
    repo: did,
    collection: COLLECTIONS.grimoire,
    rkey: TID.nextStr(),
    record: {
      $type: COLLECTIONS.grimoire,
      postUri: post.uri,
      planetLabel: post.planet_label,
      vibeScore: post.vibe_score,
      resonanceExplanation: post.resonance_explanation,
      savedAt: new Date().toISOString(),
    },
  });
}

export async function listGrimoire(agent: Agent, did: string): Promise<GrimoireEntry[]> {
  try {
    const entries: GrimoireEntry[] = [];
    let cursor: string | undefined;

    do {
      const { data } = await agent.com.atproto.repo.listRecords({
        repo: did,
        collection: COLLECTIONS.grimoire,
        limit: 100,
        cursor,
      });

      for (const record of data.records) {
        const val = record.value as Record<string, unknown>;
        entries.push({
          rkey: record.uri.split('/').pop()!,
          postUri: val.postUri as string,
          planetLabel: val.planetLabel as string,
          vibeScore: val.vibeScore as number | undefined,
          resonanceExplanation: val.resonanceExplanation as string | undefined,
          savedAt: val.savedAt as string,
        });
      }

      cursor = data.cursor;
    } while (cursor);

    return entries;
  } catch {
    return [];
  }
}

export async function deleteFromGrimoire(agent: Agent, rkey: string): Promise<void> {
  const did = agent.did;
  if (!did) throw new Error('Agent not authenticated');

  await agent.com.atproto.repo.deleteRecord({
    repo: did,
    collection: COLLECTIONS.grimoire,
    rkey,
  });
}

// --- Classification Cache ---

export type PostClassification = {
  postUri: string;
  planetLabel: 'Mars' | 'Venus' | 'Mercury' | 'Moon' | 'Saturn';
  vibeScore: number;
  resonanceExplanation: string;
  createdAt: string;
};

// Convert URI to a hex string that is a valid rkey
export function uriToRkey(uri: string): string {
  let hex = '';
  for (let i = 0; i < uri.length; i++) {
    hex += uri.charCodeAt(i).toString(16).padStart(2, '0');
  }
  return hex;
}

export async function writeClassification(
  agent: Agent,
  classification: Omit<PostClassification, 'createdAt'>
): Promise<void> {
  const did = agent.did;
  if (!did) throw new Error('Agent not authenticated');

  const rkey = uriToRkey(classification.postUri);
  await agent.com.atproto.repo.putRecord({
    repo: did,
    collection: COLLECTIONS.classification,
    rkey,
    record: {
      $type: COLLECTIONS.classification,
      postUri: classification.postUri,
      planetLabel: classification.planetLabel,
      vibeScore: classification.vibeScore,
      resonanceExplanation: classification.resonanceExplanation,
      createdAt: new Date().toISOString(),
    },
  });
}

export async function readClassification(
  agent: Agent,
  did: string,
  postUri: string
): Promise<PostClassification | null> {
  try {
    const rkey = uriToRkey(postUri);
    const { data } = await agent.com.atproto.repo.getRecord({
      repo: did,
      collection: COLLECTIONS.classification,
      rkey,
    });
    const val = data.value as Record<string, unknown>;
    return {
      postUri: val.postUri as string,
      planetLabel: val.planetLabel as any,
      vibeScore: val.vibeScore as number,
      resonanceExplanation: val.resonanceExplanation as string,
      createdAt: val.createdAt as string,
    };
  } catch {
    return null;
  }
}

