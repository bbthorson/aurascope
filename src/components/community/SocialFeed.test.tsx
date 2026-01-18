import React from 'react';
import { render, screen } from '@testing-library/react';
import SocialFeed from './SocialFeed';
import { FeedViewPost } from '@atproto/api/dist/client/types/app/bsky/feed/defs';
import { vi, describe, it, expect } from 'vitest';
import '@testing-library/jest-dom/vitest';

// Mock dependencies
vi.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => <img {...props} />,
}));

vi.mock('@atproto/api', () => {
    return {
        AppBskyEmbedImages: {
            isView: () => true,
        },
        AppBskyFeedPost: {
            isRecord: () => true,
        }
    }
});

const mockPost: FeedViewPost = {
  post: {
    uri: 'at://did:plc:123/app.bsky.feed.post/123',
    cid: 'cid123',
    author: {
      did: 'did:plc:123',
      handle: 'test.bsky.social',
      displayName: 'Test User',
      avatar: 'https://example.com/avatar.jpg',
    },
    record: {
      text: 'Hello World',
      createdAt: new Date().toISOString(),
    },
    likeCount: 5,
    repostCount: 2,
    replyCount: 1,
    indexedAt: new Date().toISOString(),
    viewer: {},
    embed: {
        $type: 'app.bsky.embed.images#view',
        images: [
            {
                thumb: 'https://example.com/thumb.jpg',
                fullsize: 'https://example.com/full.jpg',
                alt: 'A beautiful sunset',
                aspectRatio: { width: 100, height: 100 }
            }
        ]
    }
  },
};

describe('SocialFeedItem', () => {
    // Note: SocialFeed renders SocialFeedItem. We can test SocialFeed with one post.
  it('renders with correct aria-labels and alt text', () => {
    render(<SocialFeed posts={[mockPost]} />);

    // Check alt text
    const image = screen.getByAltText('A beautiful sunset');
    expect(image).toBeInTheDocument();

    // Check aria-labels
    const likeButton = screen.getByRole('button', { name: /Like post by Test User, 5 likes/i });
    expect(likeButton).toBeInTheDocument();

    const repostButton = screen.getByRole('button', { name: /Repost by Test User, 2 reposts/i });
    expect(repostButton).toBeInTheDocument();

    const replyButton = screen.getByRole('button', { name: /Reply to Test User, 1 replies/i });
    expect(replyButton).toBeInTheDocument();
  });
});
