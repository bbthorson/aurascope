import type { Thread } from './types';

/**
 * Placeholder until the Bluesky client layer lands. Replaced by
 * app.bsky.feed.getTimeline through the user's own session — see
 * docs/client-first.md for the sequencing.
 */
export const MOCK_THREADS: Thread[] = [
  {
    uri: 'at://example/1',
    name: 'Orla Byrne',
    handle: '@orla.codes',
    stamp: 'Venus',
    text: 'reading old letters from people who had no idea how anything turned out. they were so specific about the weather.',
    kept: 17,
    returned: 44,
    replies: [
      {
        uri: 'at://example/1/r1',
        name: 'Margaux Feld',
        handle: '@margaux.bsky.social',
        text: "my grandmother's letters are 60% barometric pressure and 40% who had died. i find it unbearably moving now and did not at nineteen.",
      },
      {
        uri: 'at://example/1/r2',
        name: 'Wren Hex',
        handle: '@hexwren.bsky.social',
        text: "weather was the only thing they could be certain the reader would also be experiencing. it's a handshake.",
        deep: true,
      },
    ],
  },
  {
    uri: 'at://example/2',
    name: 'Tucker Fell',
    handle: '@tuckerfell.bsky.social',
    stamp: 'Saturn',
    text: 'the thing nobody tells you about shipping is that the week after is quieter than you expected, and you have to sit in it.',
    kept: 9,
    returned: 22,
    replies: [
      {
        uri: 'at://example/2/r1',
        name: 'Wren Hex',
        handle: '@hexwren.bsky.social',
        text: 'post-launch flatness is real and nobody schedules for it. we plan the sprint and not the comedown.',
      },
    ],
  },
  {
    uri: 'at://example/3',
    name: 'Wren Hex',
    handle: '@hexwren.bsky.social',
    stamp: 'Moon',
    text: 'genuinely believe half of what we call burnout is just grief with a productivity vocabulary',
    kept: 23,
    returned: 18,
    replies: [
      {
        uri: 'at://example/3/r1',
        name: 'Orla Byrne',
        handle: '@orla.codes',
        text: '"i\'m so tired" is a much easier sentence than any of the true ones underneath it.',
      },
      {
        uri: 'at://example/3/r2',
        name: 'Tucker Fell',
        handle: '@tuckerfell.bsky.social',
        text: 'the productivity framing also implies a fix. grief does not have a fix, it has a duration.',
        deep: true,
      },
    ],
  },
  {
    uri: 'at://example/4',
    name: 'Dmitri Sallow',
    handle: '@dmitri.bsky.social',
    stamp: 'Mercury',
    text: 'started leaving my phone in the other room during dinner. three weeks in. my brain feels like it has a basement again.',
    kept: 7,
    returned: 12,
    replies: [],
  },
  {
    uri: 'at://example/5',
    name: 'Margaux Feld',
    handle: '@margaux.bsky.social',
    stamp: 'Moon',
    text: 'spent forty minutes watching a spider rebuild the same web the wind kept taking down. i do not have a lesson. i just think about her a lot.',
    kept: 31,
    returned: 58,
    replies: [
      {
        uri: 'at://example/5/r1',
        name: 'Dmitri Sallow',
        handle: '@dmitri.bsky.social',
        text: 'the not-having-a-lesson is the whole post. everything else would ruin it.',
      },
    ],
  },
];
