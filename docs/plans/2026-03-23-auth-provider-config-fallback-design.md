# Auth Provider Config Fallback Design

**Date:** 2026-03-23

**Scope:** Prevent the frontend from crashing during bootstrap when required Supabase browser environment variables are missing, and replace that failure with an explicit setup screen.

## Goal

- Keep the existing authenticated app flow unchanged when Supabase browser configuration is valid.
- Catch predictable frontend bootstrap failures caused by missing `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY`.
- Render a targeted setup screen that tells a developer what is missing and how to fix it locally.

## Current State

- `frontend/src/lib/supabase/client.ts` reads required browser env vars and throws immediately when one is missing.
- `frontend/src/auth/AuthProvider.tsx` initializes the Supabase browser client as part of provider setup and assumes that initialization always succeeds.
- When frontend env configuration is incomplete, the app fails before mounting any useful UI.
- The codebase already supports explicit client injection into `AuthProvider`, which is used by tests and should remain intact.

## Chosen Approach

Keep the public `AuthProvider` API unchanged and split its internal responsibilities into two phases:

1. **Bootstrap phase**
   - Resolve the Supabase browser client once.
   - If a client is passed explicitly, use it as-is.
   - If browser client creation throws, capture the message and stop before mounting auth session logic.
2. **Session phase**
   - Run the existing session bootstrap, auth subscription, and token access logic only when a valid client exists.

This isolates a startup-only configuration failure from the normal authenticated runtime.

## UI Behavior

- On missing frontend configuration, render a dedicated setup screen from `AuthProvider`.
- Show a clear heading such as `Frontend configuration required`.
- Include the original error message returned by the env reader so the missing key is explicit.
- Include a short recovery path that points developers to `frontend/.env.example` and names:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_BACKEND_URL`
- Do not mount children while the provider is in this failed bootstrap state.

## Data Flow

- `AuthProvider` becomes the bootstrap guard.
- `AuthProviderSession` owns:
  - initial `getSession()`
  - `onAuthStateChange()` subscription
  - cached access-token lookup through `getAccessToken()`
- `useAuth()` and `useOptionalAuth()` remain unchanged, which avoids touching downstream consumers.

## Error Handling Boundaries

- This fallback only covers deterministic frontend setup failures during Supabase browser client creation.
- It does not replace runtime handling for:
  - expired sessions
  - network failures during `getSession()`
  - later API errors
- Those behaviors remain in the existing auth/session flow.

## Testing Strategy

- Add a focused frontend test that mocks `getSupabaseBrowserClient()` to throw `Missing required frontend environment variable: VITE_SUPABASE_URL`.
- Verify the current failure path first by running the new test before implementation.
- After the fix, assert:
  - the configuration heading is rendered
  - the original error message is rendered
  - child content is not rendered
- Re-run the existing auth tests to confirm the injected-client path still works.

## Non-Goals

- No changes to env parsing semantics in `frontend/src/lib/supabase/client.ts`
- No global error boundary changes
- No runtime retry logic for missing frontend env vars
