import AppShell from '@/app/AppShell';
import {useOptionalAuth} from '@/auth/AuthProvider';

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0a0a0c] px-6 text-stone-200">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#121316]/80 p-8 text-center shadow-2xl shadow-black/30">
        <p className="text-xs uppercase tracking-[0.28em] text-[#00b4d8]">Authenticating</p>
        <h1 className="mt-4 text-3xl font-semibold text-white">Checking your studio session</h1>
        <p className="mt-3 text-sm leading-7 text-stone-400">Loading your Supabase session before opening the workspace.</p>
      </div>
    </main>
  );
}

function SignedOutScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0a0a0c] px-6 text-stone-200">
      <section className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#121316]/85 p-8 shadow-2xl shadow-black/30">
        <p className="text-xs uppercase tracking-[0.28em] text-[#00b4d8]">Studio Access</p>
        <h1 className="mt-4 text-4xl font-semibold text-white">Sign in to continue</h1>
        <p className="mt-4 text-sm leading-7 text-stone-400">
          This productized QA workspace is backed by Supabase Auth and project-scoped APIs. Sign in with your studio account to open knowledge QA, document ingestion, and retrieval features.
        </p>
      </section>
    </main>
  );
}

export default function App() {
  const auth = useOptionalAuth();
  if (!auth) {
    return <AppShell />;
  }

  if (auth.isLoading) {
    return <LoadingScreen />;
  }

  if (!auth.isAuthenticated) {
    return <SignedOutScreen />;
  }

  return <AppShell />;
}
