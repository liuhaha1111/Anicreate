import {execSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {beforeAll, describe, expect, it} from 'vitest';

interface RuntimeEnv {
  apiUrl: string;
  anonKey: string;
  serviceRoleKey: string;
}

interface UserContext {
  id: string;
  email: string;
  password: string;
  accessToken: string;
}

interface SeedContext {
  projectAId: string;
  projectBId: string;
  snapshotAId: string;
  snapshotBId: string;
  chunkAId: string;
  chunkBId: string;
  vectorA: number[];
  vectorB: number[];
  userA: UserContext;
  userB: UserContext;
}

type JsonRecord = Record<string, unknown>;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const repoRoot = resolve(__dirname, '../../../..');

const runtime = resolveRuntimeEnv();
let seeded: SeedContext;

function resolveRuntimeEnv(): RuntimeEnv {
  const valuesFromStatus = readSupabaseStatusEnv();

  const apiUrl = process.env.SUPABASE_URL ?? valuesFromStatus.API_URL ?? 'http://127.0.0.1:54321';
  const anonKey = process.env.SUPABASE_ANON_KEY ?? valuesFromStatus.ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? valuesFromStatus.SERVICE_ROLE_KEY;

  if (!anonKey || !serviceRoleKey) {
    throw new Error('Missing Supabase keys. Ensure `npx supabase start` is running.');
  }

  return {apiUrl, anonKey, serviceRoleKey};
}

function readSupabaseStatusEnv(): Record<string, string> {
  const output = execSync('npx supabase status -o env', {
    cwd: repoRoot,
    encoding: 'utf8',
  });

  const parsed: Record<string, string> = {};
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || !line.includes('=')) {
      continue;
    }

    const separator = line.indexOf('=');
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim().replace(/^"|"$/g, '');
    parsed[key] = value;
  }

  return parsed;
}

function restHeaders(apiKey: string, bearerToken: string) {
  return {
    apikey: apiKey,
    authorization: `Bearer ${bearerToken}`,
    'content-type': 'application/json',
  };
}

async function parseResponse(response: Response) {
  const text = await response.text();
  if (!text) {
    return null;
  }

  return JSON.parse(text) as JsonRecord | JsonRecord[];
}

async function createAuthUser(email: string, password: string) {
  const response = await fetch(`${runtime.apiUrl}/auth/v1/admin/users`, {
    method: 'POST',
    headers: restHeaders(runtime.serviceRoleKey, runtime.serviceRoleKey),
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
    }),
  });

  const body = await parseResponse(response);
  if (!response.ok || !body || Array.isArray(body) || typeof body.id !== 'string') {
    throw new Error(`Failed to create auth user (${response.status}): ${JSON.stringify(body)}`);
  }

  return body.id;
}

async function signInUser(email: string, password: string) {
  const response = await fetch(`${runtime.apiUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: runtime.anonKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({email, password}),
  });

  const body = await parseResponse(response);
  if (!response.ok || !body || Array.isArray(body) || typeof body.access_token !== 'string') {
    throw new Error(`Failed to sign in (${response.status}): ${JSON.stringify(body)}`);
  }

  return body.access_token;
}

async function adminInsert(table: string, payload: JsonRecord) {
  const response = await fetch(`${runtime.apiUrl}/rest/v1/${table}?select=*`, {
    method: 'POST',
    headers: {
      ...restHeaders(runtime.serviceRoleKey, runtime.serviceRoleKey),
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
  });

  const body = await parseResponse(response);
  if (!response.ok || !Array.isArray(body) || body.length !== 1) {
    throw new Error(`Admin insert failed for ${table} (${response.status}): ${JSON.stringify(body)}`);
  }

  return body[0] as JsonRecord;
}

async function userRpc(user: UserContext, functionName: string, payload: JsonRecord) {
  const response = await fetch(`${runtime.apiUrl}/rest/v1/rpc/${functionName}`, {
    method: 'POST',
    headers: {
      apikey: runtime.anonKey,
      authorization: `Bearer ${user.accessToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const body = await parseResponse(response);
  return {status: response.status, body};
}

function makeVector(seedIndex: number) {
  return Array.from({length: 1536}, (_, index) => (index === seedIndex ? 1 : 0));
}

beforeAll(async () => {
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const userAEmail = `vector-user-a-${runId}@example.com`;
  const userBEmail = `vector-user-b-${runId}@example.com`;
  const password = `Pass-${runId}-A1!`;

  const userAId = await createAuthUser(userAEmail, password);
  const userBId = await createAuthUser(userBEmail, password);

  const userAToken = await signInUser(userAEmail, password);
  const userBToken = await signInUser(userBEmail, password);

  const studioA = await adminInsert('studios', {name: `Vector Studio A ${runId}`});
  const studioB = await adminInsert('studios', {name: `Vector Studio B ${runId}`});
  const studioAId = String(studioA.id);
  const studioBId = String(studioB.id);

  await adminInsert('studio_members', {
    studio_id: studioAId,
    user_id: userAId,
    role: 'owner',
  });
  await adminInsert('studio_members', {
    studio_id: studioBId,
    user_id: userBId,
    role: 'owner',
  });

  const projectA = await adminInsert('projects', {
    studio_id: studioAId,
    name: `Vector Project A ${runId}`,
  });
  const projectB = await adminInsert('projects', {
    studio_id: studioBId,
    name: `Vector Project B ${runId}`,
  });
  const projectAId = String(projectA.id);
  const projectBId = String(projectB.id);

  const documentAId = randomUUID();
  const documentBId = randomUUID();
  await adminInsert('documents', {
    id: documentAId,
    project_id: projectAId,
    filename: `vector-a-${runId}.txt`,
    mime_type: 'text/plain',
    status: 'ready',
    storage_path: `${studioAId}/${projectAId}/${documentAId}/vector-a.txt`,
  });
  await adminInsert('documents', {
    id: documentBId,
    project_id: projectBId,
    filename: `vector-b-${runId}.txt`,
    mime_type: 'text/plain',
    status: 'ready',
    storage_path: `${studioBId}/${projectBId}/${documentBId}/vector-b.txt`,
  });

  const vectorA = makeVector(0);
  const vectorB = makeVector(1);

  const snapshotA = await adminInsert('entity_snapshots', {
    project_id: projectAId,
    entity_type: 'project',
    entity_id: `project-a-${runId}`,
    title: 'Project A Snapshot',
    content: 'Harbor machine notes for project A.',
    metadata: {},
    embedding: vectorA,
  });
  const snapshotB = await adminInsert('entity_snapshots', {
    project_id: projectBId,
    entity_type: 'project',
    entity_id: `project-b-${runId}`,
    title: 'Project B Snapshot',
    content: 'Foreign project vector content.',
    metadata: {},
    embedding: vectorB,
  });

  const chunkA = await adminInsert('document_chunks', {
    document_id: documentAId,
    project_id: projectAId,
    chunk_index: 0,
    content: 'Dock alarms pulse across project A.',
    embedding: vectorA,
  });
  const chunkB = await adminInsert('document_chunks', {
    document_id: documentBId,
    project_id: projectBId,
    chunk_index: 0,
    content: 'Foreign project B chunk.',
    embedding: vectorB,
  });

  seeded = {
    projectAId,
    projectBId,
    snapshotAId: String(snapshotA.id),
    snapshotBId: String(snapshotB.id),
    chunkAId: String(chunkA.id),
    chunkBId: String(chunkB.id),
    vectorA,
    vectorB,
    userA: {
      id: userAId,
      email: userAEmail,
      password,
      accessToken: userAToken,
    },
    userB: {
      id: userBId,
      email: userBEmail,
      password,
      accessToken: userBToken,
    },
  };
}, 60_000);

describe('knowledge QA vector search RLS', () => {
  it('returns vector matches only for the current project', async () => {
    const snapshotMatches = await userRpc(seeded.userA, 'match_entity_snapshots', {
      target_project_id: seeded.projectAId,
      query_embedding: seeded.vectorA,
      match_count: 5,
    });
    const chunkMatches = await userRpc(seeded.userA, 'match_document_chunks', {
      target_project_id: seeded.projectAId,
      query_embedding: seeded.vectorA,
      match_count: 5,
    });

    expect(snapshotMatches.status).toBe(200);
    expect(chunkMatches.status).toBe(200);
    expect(snapshotMatches.body).toEqual([
      expect.objectContaining({
        id: seeded.snapshotAId,
        project_id: seeded.projectAId,
      }),
    ]);
    expect(chunkMatches.body).toEqual([
      expect.objectContaining({
        id: seeded.chunkAId,
        project_id: seeded.projectAId,
      }),
    ]);
  });

  it('does not expose another studio\'s vector matches to authenticated members', async () => {
    const foreignSnapshotMatches = await userRpc(seeded.userA, 'match_entity_snapshots', {
      target_project_id: seeded.projectBId,
      query_embedding: seeded.vectorB,
      match_count: 5,
    });
    const foreignChunkMatches = await userRpc(seeded.userA, 'match_document_chunks', {
      target_project_id: seeded.projectBId,
      query_embedding: seeded.vectorB,
      match_count: 5,
    });

    expect(foreignSnapshotMatches.status).toBe(200);
    expect(foreignChunkMatches.status).toBe(200);
    expect(foreignSnapshotMatches.body).toEqual([]);
    expect(foreignChunkMatches.body).toEqual([]);
  });
});
