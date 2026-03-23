import {execSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';

export interface RuntimeEnv {
  apiUrl: string;
  anonKey: string;
  serviceRoleKey: string;
}

interface SupabaseValues {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

export interface ResolveSupabaseRuntimeEnvDeps {
  env?: NodeJS.ProcessEnv;
  projectRoot?: string;
  envFilePath?: string;
  envFileExistsFn?: (path: string) => boolean;
  readEnvFileFn?: (path: string) => string;
  execSyncFn?: (command: string, options: {cwd: string; encoding: 'utf8'}) => string;
}

function cleanValue(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function parseKeyValueText(content: string) {
  const parsed: Record<string, string> = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) {
      continue;
    }

    const separator = line.indexOf('=');
    const rawKey = line.slice(0, separator).trim().replace(/^export\s+/, '');
    const rawValue = line.slice(separator + 1).trim();
    parsed[rawKey] = rawValue.replace(/^"|"$/g, '').replace(/^'|'$/g, '');
  }

  return parsed;
}

function readValuesFromEnv(input: NodeJS.ProcessEnv | Record<string, string | undefined>): SupabaseValues {
  return {
    SUPABASE_URL: cleanValue(input.SUPABASE_URL),
    SUPABASE_ANON_KEY: cleanValue(input.SUPABASE_ANON_KEY),
    SUPABASE_SERVICE_ROLE_KEY: cleanValue(input.SUPABASE_SERVICE_ROLE_KEY),
  };
}

function readValuesFromEnvFile(
  envFilePath: string,
  envFileExistsFn: (path: string) => boolean,
  readEnvFileFn: (path: string) => string,
): SupabaseValues {
  if (!envFileExistsFn(envFilePath)) {
    return {};
  }

  return readValuesFromEnv(parseKeyValueText(readEnvFileFn(envFilePath)));
}

function mergeValues(primary: SupabaseValues, fallback: SupabaseValues): SupabaseValues {
  return {
    SUPABASE_URL: primary.SUPABASE_URL ?? fallback.SUPABASE_URL,
    SUPABASE_ANON_KEY: primary.SUPABASE_ANON_KEY ?? fallback.SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: primary.SUPABASE_SERVICE_ROLE_KEY ?? fallback.SUPABASE_SERVICE_ROLE_KEY,
  };
}

function hasRequiredKeys(values: SupabaseValues) {
  return Boolean(values.SUPABASE_ANON_KEY && values.SUPABASE_SERVICE_ROLE_KEY);
}

function readSupabaseStatusEnv(execSyncFn: (command: string, options: {cwd: string; encoding: 'utf8'}) => string, cwd: string) {
  return parseKeyValueText(
    execSyncFn('npx supabase status -o env', {
      cwd,
      encoding: 'utf8',
    }),
  );
}

export function resolveSupabaseRuntimeEnv(deps: ResolveSupabaseRuntimeEnvDeps = {}): RuntimeEnv {
  const projectRoot = deps.projectRoot ?? process.cwd();
  const envFilePath = deps.envFilePath ?? resolve(projectRoot, 'backend/.env');
  const envValues = readValuesFromEnv(deps.env ?? process.env);

  if (hasRequiredKeys(envValues)) {
    return {
      apiUrl: envValues.SUPABASE_URL ?? 'http://127.0.0.1:54321',
      anonKey: envValues.SUPABASE_ANON_KEY!,
      serviceRoleKey: envValues.SUPABASE_SERVICE_ROLE_KEY!,
    };
  }

  const envFileValues = readValuesFromEnvFile(
    envFilePath,
    deps.envFileExistsFn ?? existsSync,
    deps.readEnvFileFn ?? ((path) => readFileSync(path, 'utf8')),
  );
  const combinedValues = mergeValues(envValues, envFileValues);

  if (hasRequiredKeys(combinedValues)) {
    return {
      apiUrl: combinedValues.SUPABASE_URL ?? 'http://127.0.0.1:54321',
      anonKey: combinedValues.SUPABASE_ANON_KEY!,
      serviceRoleKey: combinedValues.SUPABASE_SERVICE_ROLE_KEY!,
    };
  }

  const valuesFromStatus = readSupabaseStatusEnv(deps.execSyncFn ?? execSync, projectRoot);
  const statusValues: SupabaseValues = {
    SUPABASE_URL: cleanValue(valuesFromStatus.API_URL),
    SUPABASE_ANON_KEY: cleanValue(valuesFromStatus.ANON_KEY),
    SUPABASE_SERVICE_ROLE_KEY: cleanValue(valuesFromStatus.SERVICE_ROLE_KEY),
  };
  const resolvedValues = mergeValues(combinedValues, statusValues);

  if (!resolvedValues.SUPABASE_ANON_KEY || !resolvedValues.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Missing Supabase keys. Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY or configure local Supabase.');
  }

  return {
    apiUrl: resolvedValues.SUPABASE_URL ?? 'http://127.0.0.1:54321',
    anonKey: resolvedValues.SUPABASE_ANON_KEY,
    serviceRoleKey: resolvedValues.SUPABASE_SERVICE_ROLE_KEY,
  };
}
