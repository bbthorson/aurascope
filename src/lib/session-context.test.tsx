import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { SessionProvider, useSession } from './session-context';
import * as atpOauth from '@/lib/atp-oauth';

// Mock @atproto/api
vi.mock('@atproto/api', () => {
    return {
        Agent: class {
            did: string | undefined;
            constructor(session: any) {
                this.did = session?.sub || session?.did;
            }
        },
    };
});

// Mock @/lib/atp-oauth
vi.mock('@/lib/atp-oauth', () => ({
    getOAuthClient: vi.fn(),
}));

const mockClient = {
    init: vi.fn(),
    signIn: vi.fn(),
    initCallback: vi.fn(),
    revoke: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
};

// Test component to access context
const TestComponent = () => {
    const { session, oauthSignIn, logout, handleOAuthCallback } = useSession();
    return (
        <div>
            <div data-testid="session-status">{session ? 'LoggedIn' : 'LoggedOut'}</div>
            <button onClick={() => oauthSignIn('test.bsky.social')}>Login</button>
            <button onClick={() => logout()}>Logout</button>
            <button onClick={() => handleOAuthCallback(new URLSearchParams('code=123'))}>Callback</button>
        </div>
    );
};

describe('SessionContext', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (atpOauth.getOAuthClient as any).mockResolvedValue(mockClient);
        mockClient.init.mockResolvedValue(undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('renders children', () => {
        render(
            <SessionProvider>
                <div>Child Content</div>
            </SessionProvider>
        );
        expect(screen.getByText('Child Content')).toBeDefined();
    });

    it('initializes and checks session via client.init()', async () => {
        mockClient.init.mockResolvedValue(undefined);

        render(
            <SessionProvider>
                <TestComponent />
            </SessionProvider>
        );

        await waitFor(() => {
            expect(mockClient.init).toHaveBeenCalled();
        });
        expect(screen.getByTestId('session-status').textContent).toBe('LoggedOut');
    });

    it('handles oauthSignIn', async () => {
        render(
            <SessionProvider>
                <TestComponent />
            </SessionProvider>
        );

        await act(async () => {
            const buttons = screen.getAllByText('Login');
            buttons[0].click();
        });

        expect(mockClient.signIn).toHaveBeenCalledWith('test.bsky.social', expect.objectContaining({ state: expect.any(String) }));
    });

    it('handles logout', async () => {
        render(
            <SessionProvider>
                <TestComponent />
            </SessionProvider>
        );

        await act(async () => {
            const buttons = screen.getAllByText('Logout');
            buttons[0].click();
        });

        const statusElements = screen.getAllByTestId('session-status');
        expect(statusElements[0].textContent).toBe('LoggedOut');
    });
});
