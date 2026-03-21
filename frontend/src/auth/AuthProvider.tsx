import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  getSupabaseBrowserClient,
  type AuthSession,
  type SupabaseBrowserClient,
} from '@/lib/supabase/client';

export type {AuthSession, SupabaseBrowserClient};

export interface AuthContextValue {
  authClient: SupabaseBrowserClient;
  session: AuthSession | null;
  user: AuthSession['user'] | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  client,
}: {
  children: ReactNode;
  client?: SupabaseBrowserClient;
}) {
  const authClient = client ?? getSupabaseBrowserClient();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const authClientRef = useRef(authClient);
  const accessTokenRef = useRef<string | null>(null);
  authClientRef.current = authClient;
  accessTokenRef.current = session?.access_token ?? null;

  const [getAccessToken] = useState(
    () => async () => {
      if (accessTokenRef.current) {
        return accessTokenRef.current;
      }

      const {data, error} = await authClientRef.current.auth.getSession();
      if (error) {
        return null;
      }

      const nextSession = data.session ?? null;
      accessTokenRef.current = nextSession?.access_token ?? null;
      setSession(nextSession);
      setIsLoading(false);
      return accessTokenRef.current;
    },
  );

  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      const {data, error} = await authClient.auth.getSession();
      if (cancelled) {
        return;
      }

      if (error) {
        setSession(null);
        setIsLoading(false);
        return;
      }

      setSession(data.session ?? null);
      setIsLoading(false);
    }

    void loadSession();

    const {
      data: {subscription},
    } = authClient.auth.onAuthStateChange((_event, nextSession) => {
      if (cancelled) {
        return;
      }

      setSession(nextSession ?? null);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [authClient]);

  return (
    <AuthContext.Provider
      value={{
        authClient,
        session,
        user: session?.user ?? null,
        accessToken: session?.access_token ?? null,
        isAuthenticated: Boolean(session),
        isLoading,
        getAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useOptionalAuth() {
  return useContext(AuthContext);
}

export function useAuth() {
  const context = useOptionalAuth();
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
