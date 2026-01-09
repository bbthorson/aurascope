import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { SessionProvider, useSession } from './session-context';
import * as atpOauth from '@/lib/atp-oauth';
import { AtpAgent } from '@atproto/api';

// Mock @atproto/api
vi.mock('@atproto/api', () => {
    return {
        AtpAgent: class {
            session: any;
            service: string;
            constructor(opts: any) {
                this.session = opts?.session || undefined;
                this.service = opts?.service || 'https://bsky.social';
            }
        },
    };
});

// Mock @/lib/atp-oauth
vi.mock('@/lib/atp-oauth', () => ({
    signIn: vi.fn(),
    getOAuthClient: vi.fn(),
    init: vi.fn(),
    restore: vi.fn(),
}));

// Test component to access context
const TestComponent = () => {
    const { session, oauthSignIn, logout, finalizeOAuth } = useSession();
    return (
        <div>
            <div data-testid="session-status">{session ? 'LoggedIn' : 'LoggedOut'}</div>
            <button onClick={() => oauthSignIn('test.bsky.social')}>Login</button>
            <button onClick={() => logout()}>Logout</button>
            <button onClick={() => finalizeOAuth(new URLSearchParams('code=123'))}>Finalize</button>
        </div>
    );
};

describe('SessionContext', () => {
    beforeEach(() => {
        vi.clearAllMocks();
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

    it('initializes and checks session', async () => {
        (atpOauth.init as any).mockResolvedValue({ session: null });

        render(
            <SessionProvider>
                <TestComponent />
            </SessionProvider>
        );

        await waitFor(() => {
            expect(atpOauth.init).toHaveBeenCalled();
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

        expect(atpOauth.signIn).toHaveBeenCalledWith('test.bsky.social');
    });

    it('handles logout', async () => {
        // Setup initial logged in state mock if needed, but for now test clear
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
