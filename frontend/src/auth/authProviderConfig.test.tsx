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
