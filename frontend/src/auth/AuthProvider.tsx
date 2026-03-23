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

function FrontendConfigErrorScreen({message}: {message: string}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0a0a0c] px-6 text-stone-200">
      <section className="w-full max-w-2xl rounded-3xl border border-[#ef4444]/30 bg-[#121316]/90 p-8 shadow-2xl shadow-black/30">
        <p className="text-xs uppercase tracking-[0.28em] text-[#f97316]">Frontend Setup</p>
        <h1 className="mt-4 text-4xl font-semibold text-white">Frontend configuration required</h1>
        <p className="mt-4 text-sm leading-7 text-stone-300">
          The app could not initialize Supabase in the browser, so the workspace was not mounted.
        </p>
        <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4 font-mono text-sm text-[#fca5a5]">
          {message}
        </div>
        <div className="mt-6 space-y-2 text-sm leading-7 text-stone-400">
          <p>Create <code>frontend/.env</code> from <code>frontend/.env.example</code>.</p>
          <p>Fill in <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code>, and <code>VITE_BACKEND_URL</code>.</p>
        </div>
      </section>
    </main>
  );
}

function AuthProviderSession({
  authClient,
  children,
}: {
  authClient: SupabaseBrowserClient;
  children: ReactNode;
}) {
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

export function AuthProvider({
  children,
  client,
}: {
  children: ReactNode;
  client?: SupabaseBrowserClient;
}) {
  const [authClientResult] = useState<{
    authClient: SupabaseBrowserClient | null;
    initError: string | null;
  }>(() => {
    if (client) {
      return {
        authClient: client,
        initError: null,
      };
    }

    try {
      return {
        authClient: getSupabaseBrowserClient(),
        initError: null,
      };
    } catch (error) {
      return {
        authClient: null,
        initError: error instanceof Error ? error.message : 'Unknown frontend initialization error',
      };
    }
  });

  if (!authClientResult.authClient) {
    return <FrontendConfigErrorScreen message={authClientResult.initError ?? 'Unknown frontend initialization error'} />;
  }

  return <AuthProviderSession authClient={authClientResult.authClient}>{children}</AuthProviderSession>;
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
