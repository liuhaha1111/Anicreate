import {describe, expect, it, vi} from 'vitest';
import {resolveSupabaseRuntimeEnv} from './runtimeEnv.js';

describe('resolveSupabaseRuntimeEnv', () => {
  it('uses explicit environment values without calling local supabase status', () => {
    const execSyncFn = vi.fn();

    const runtime = resolveSupabaseRuntimeEnv({
      env: {
        SUPABASE_URL: 'https://hosted-project.supabase.co',
        SUPABASE_ANON_KEY: 'hosted-anon-key',
        SUPABASE_SERVICE_ROLE_KEY: 'hosted-service-role-key',
      },
      execSyncFn,
    });

    expect(runtime).toEqual({
      apiUrl: 'https://hosted-project.supabase.co',
      anonKey: 'hosted-anon-key',
      serviceRoleKey: 'hosted-service-role-key',
    });
    expect(execSyncFn).not.toHaveBeenCalled();
  });

  it('uses backend env-file values before falling back to local supabase status', () => {
    const execSyncFn = vi.fn();

    const runtime = resolveSupabaseRuntimeEnv({
      env: {},
      envFilePath: 'D:/codex_code/Anicreate/backend/.env',
      envFileExistsFn: vi.fn().mockReturnValue(true),
      readEnvFileFn: vi.fn().mockReturnValue([
        'SUPABASE_URL="https://hosted-file.supabase.co"',
        'SUPABASE_ANON_KEY="file-anon-key"',
        'SUPABASE_SERVICE_ROLE_KEY="file-service-role-key"',
      ].join('\n')),
      execSyncFn,
    });

    expect(runtime).toEqual({
      apiUrl: 'https://hosted-file.supabase.co',
      anonKey: 'file-anon-key',
      serviceRoleKey: 'file-service-role-key',
    });
    expect(execSyncFn).not.toHaveBeenCalled();
  });

  it('falls back to local supabase status when env and env file values are unavailable', () => {
    const execSyncFn = vi.fn().mockReturnValue([
      'API_URL="http://127.0.0.1:54321"',
      'ANON_KEY="local-anon-key"',
      'SERVICE_ROLE_KEY="local-service-role-key"',
    ].join('\n'));

    const runtime = resolveSupabaseRuntimeEnv({
      env: {},
      envFileExistsFn: vi.fn().mockReturnValue(false),
      execSyncFn,
      projectRoot: 'D:/codex_code/Anicreate',
    });

    expect(runtime).toEqual({
      apiUrl: 'http://127.0.0.1:54321',
      anonKey: 'local-anon-key',
      serviceRoleKey: 'local-service-role-key',
    });
    expect(execSyncFn).toHaveBeenCalledTimes(1);
  });
});
