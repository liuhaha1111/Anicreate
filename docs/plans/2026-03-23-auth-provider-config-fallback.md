# Auth Provider Config Fallback Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make frontend auth bootstrap render a configuration error screen instead of crashing when required Supabase browser env vars are missing.

**Architecture:** Keep `AuthProvider` as the public entry point, split bootstrap from session lifecycle, and render a targeted setup screen when `getSupabaseBrowserClient()` throws during initialization. Preserve the injected-client path and current auth session behavior.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library, Supabase JS

---

### Task 1: Add the regression test for missing frontend Supabase env

**Files:**
- Create: `frontend/src/auth/authProviderConfig.test.tsx`

**Step 1: Write the failing test**

Create `frontend/src/auth/authProviderConfig.test.tsx` with a test that:

- mocks `@/lib/supabase/client`
- makes `getSupabaseBrowserClient()` throw `Missing required frontend environment variable: VITE_SUPABASE_URL`
- renders `<AuthProvider><div>workspace</div></AuthProvider>`
- expects the setup heading and error message to be visible
- expects `workspace` not to be rendered

Use this test body:

```tsx
import {render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

vi.mock('@/lib/supabase/client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/supabase/client')>('@/lib/supabase/client');

  return {
    ...actual,
    getSupabaseBrowserClient: vi.fn(() => {
      throw new Error('Missing required frontend environment variable: VITE_SUPABASE_URL');
    }),
  };
});

import {AuthProvider} from '@/auth/AuthProvider';

describe('auth configuration fallback', () => {
  it('renders a configuration message instead of crashing when Supabase env is missing', () => {
    render(
      <AuthProvider>
        <div>workspace</div>
      </AuthProvider>,
    );

    expect(screen.getByRole('heading', {name: /frontend configuration required/i})).toBeInTheDocument();
    expect(screen.getByText(/Missing required frontend environment variable: VITE_SUPABASE_URL/i)).toBeInTheDocument();
    expect(screen.queryByText('workspace')).not.toBeInTheDocument();
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm --prefix frontend test -- src/auth/authProviderConfig.test.tsx`

Expected: FAIL because `AuthProvider` still lets browser client initialization throw before rendering the fallback UI.

**Step 3: Commit**

```bash
git add frontend/src/auth/authProviderConfig.test.tsx
git commit -m "test: cover auth config fallback"
```

### Task 2: Implement the bootstrap fallback in AuthProvider

**Files:**
- Modify: `frontend/src/auth/AuthProvider.tsx`

**Step 1: Write minimal implementation**

Refactor `frontend/src/auth/AuthProvider.tsx` to:

- add a small setup screen component for bootstrap config failures
- move the existing session/auth subscription logic into an internal `AuthProviderSession`
- make `AuthProvider` resolve either:
  - the injected `client`, or
  - `getSupabaseBrowserClient()` inside a guarded initializer
- render the setup screen when client creation fails

Keep `useAuth()` and `useOptionalAuth()` unchanged.

**Step 2: Run the targeted tests to verify they pass**

Run: `npm --prefix frontend test -- src/auth/authProviderConfig.test.tsx src/auth/auth.test.tsx`

Expected: PASS

**Step 3: Run the frontend type/build verification**

Run: `npm --prefix frontend run build`

Expected: PASS with exit code `0`

**Step 4: Commit**

```bash
git add frontend/src/auth/AuthProvider.tsx frontend/src/auth/authProviderConfig.test.tsx
git commit -m "fix: add auth provider config fallback"
```
