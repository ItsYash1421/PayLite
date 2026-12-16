import { useQueryClient } from '@tanstack/react-query';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { connectAuth, UserFacingError } from '../../lib/api-client';
import { fetchMe, signIn as requestSignIn, signUp as requestSignUp } from './api';
import { clearSession, readSession, saveSession } from './token-store';
import { AuthResponse, SignInInput, SignUpInput, User } from './types';

type SessionState =
  | { status: 'restoring' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: User; token: string };

type Session = {
  state: SessionState;
  signIn: (input: SignInInput) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

const CUSTOMERS_ONLY = 'This app is for GenzPay customers. Merchants sign in on the dashboard.';

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<SessionState>({ status: 'restoring' });
  const token = useRef<string | null>(null);

  const signOut = useCallback(async () => {
    token.current = null;
    setState({ status: 'signedOut' });
    queryClient.clear();
    await clearSession();
  }, [queryClient]);

  useEffect(() => {
    connectAuth({ token: () => token.current, onUnauthorized: () => {
        signOut();
      },
    });
  }, [signOut]);

  useEffect(() => {
    let active = true;
    (async () => {
      const stored = await readSession().catch(() => null);
      if (!stored) {
        if (active) {
          setState({ status: 'signedOut' });
        }
        return;
      }
      try {
        const user = await fetchMe(stored.token);
        if (active && user.role === 'CUSTOMER') {
          token.current = stored.token;
          setState({ status: 'signedIn', user, token: stored.token });
          return;
        }
      } catch {}
      if (active) {
        await clearSession();
        setState({ status: 'signedOut' });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const start = useCallback(async (response: AuthResponse) => {
    if (response.user.role !== 'CUSTOMER') {
      throw new UserFacingError(CUSTOMERS_ONLY);
    }
    await saveSession({ token: response.accessToken, expiresAt: response.expiresAt });
    token.current = response.accessToken;
    setState({ status: 'signedIn', user: response.user, token: response.accessToken });
  }, []);

  const value = useMemo<Session>(
    () => ({
      state,
      signIn: async input => start(await requestSignIn(input)),
      signUp: async input => start(await requestSignUp(input)),
      signOut,
    }),
    [state, start, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return session;
}

export function useSignedInUser(): User {
  const { state } = useSession();
  if (state.status !== 'signedIn') {
    throw new Error('No signed-in user');
  }
  return state.user;
}
