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
  studioAId: string;
  studioBId: string;
  projectAId: string;
  projectBId: string;
  documentAId: string;
  documentBId: string;
  storageObjectAPath: string;
  storageObjectBPath: string;
  qaSessionAId: string;
  qaSessionBId: string;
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

async function adminInsertStorageObject(payload: JsonRecord) {
  const response = await fetch(`${runtime.apiUrl}/rest/v1/objects?select=id,bucket_id,name`, {
    method: 'POST',
    headers: {
      ...restHeaders(runtime.serviceRoleKey, runtime.serviceRoleKey),
      Prefer: 'return=representation',
      'Content-Profile': 'storage',
      'Accept-Profile': 'storage',
    },
    body: JSON.stringify(payload),
  });

  const body = await parseResponse(response);
  if (!response.ok || !Array.isArray(body) || body.length !== 1) {
    throw new Error(`Admin insert failed for storage.objects (${response.status}): ${JSON.stringify(body)}`);
  }

  return body[0] as JsonRecord;
}

async function userSelect(user: UserContext, table: string, query: string) {
  const response = await fetch(`${runtime.apiUrl}/rest/v1/${table}?${query}`, {
    method: 'GET',
    headers: {
      apikey: runtime.anonKey,
      authorization: `Bearer ${user.accessToken}`,
    },
  });

  const body = await parseResponse(response);
  return {status: response.status, body};
}

async function userInsert(user: UserContext, table: string, payload: JsonRecord) {
  const response = await fetch(`${runtime.apiUrl}/rest/v1/${table}?select=*`, {
    method: 'POST',
    headers: {
      apikey: runtime.anonKey,
      authorization: `Bearer ${user.accessToken}`,
      'content-type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
  });

  const body = await parseResponse(response);
  return {status: response.status, body};
}

async function userSelectStorageObjects(user: UserContext, query: string) {
  const response = await fetch(`${runtime.apiUrl}/rest/v1/objects?${query}`, {
    method: 'GET',
    headers: {
      apikey: runtime.anonKey,
      authorization: `Bearer ${user.accessToken}`,
      'Accept-Profile': 'storage',
    },
  });

  const body = await parseResponse(response);
  return {status: response.status, body};
}

async function userInsertStorageObject(user: UserContext, payload: JsonRecord) {
  const response = await fetch(`${runtime.apiUrl}/rest/v1/objects?select=id,bucket_id,name`, {
    method: 'POST',
    headers: {
      apikey: runtime.anonKey,
      authorization: `Bearer ${user.accessToken}`,
      'content-type': 'application/json',
      Prefer: 'return=representation',
      'Content-Profile': 'storage',
      'Accept-Profile': 'storage',
    },
    body: JSON.stringify(payload),
  });

  const body = await parseResponse(response);
  return {status: response.status, body};
}

beforeAll(async () => {
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const userAEmail = `rls-user-a-${runId}@example.com`;
  const userBEmail = `rls-user-b-${runId}@example.com`;
  const password = `Pass-${runId}-A1!`;

  const userAId = await createAuthUser(userAEmail, password);
  const userBId = await createAuthUser(userBEmail, password);

  const userAToken = await signInUser(userAEmail, password);
  const userBToken = await signInUser(userBEmail, password);

  const studioA = await adminInsert('studios', {name: `Studio A ${runId}`});
  const studioB = await adminInsert('studios', {name: `Studio B ${runId}`});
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
    name: `Project A ${runId}`,
  });
  const projectB = await adminInsert('projects', {
    studio_id: studioBId,
    name: `Project B ${runId}`,
  });
  const projectAId = String(projectA.id);
  const projectBId = String(projectB.id);

  const documentAId = randomUUID();
  const documentBId = randomUUID();
  const storageObjectAPath = `${studioAId}/${projectAId}/${documentAId}/a-${runId}.txt`;
  const storageObjectBPath = `${studioBId}/${projectBId}/${documentBId}/b-${runId}.txt`;

  const documentA = await adminInsert('documents', {
    id: documentAId,
    project_id: projectAId,
    filename: `a-${runId}.txt`,
    mime_type: 'text/plain',
    status: 'ready',
    storage_path: storageObjectAPath,
  });
  const documentB = await adminInsert('documents', {
    id: documentBId,
    project_id: projectBId,
    filename: `b-${runId}.txt`,
    mime_type: 'text/plain',
    status: 'ready',
    storage_path: storageObjectBPath,
  });

  await adminInsertStorageObject({
    bucket_id: 'qa-documents',
    name: storageObjectAPath,
    metadata: {'seeded-by': 'knowledgeQaRls'},
  });
  await adminInsertStorageObject({
    bucket_id: 'qa-documents',
    name: storageObjectBPath,
    metadata: {'seeded-by': 'knowledgeQaRls'},
  });

  const qaSessionA = await adminInsert('qa_sessions', {
    project_id: projectAId,
    title: `Session A ${runId}`,
    created_by: userAId,
  });
  const qaSessionB = await adminInsert('qa_sessions', {
    project_id: projectBId,
    title: `Session B ${runId}`,
    created_by: userBId,
  });

  seeded = {
    studioAId,
    studioBId,
    projectAId,
    projectBId,
    documentAId: String(documentA.id),
    documentBId: String(documentB.id),
    storageObjectAPath,
    storageObjectBPath,
    qaSessionAId: String(qaSessionA.id),
    qaSessionBId: String(qaSessionB.id),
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

describe('knowledge QA RLS', () => {
  it('allows studio members to read only their own projects', async () => {
    const forUserA = await userSelect(seeded.userA, 'projects', 'select=id,studio_id');
    const forUserB = await userSelect(seeded.userB, 'projects', 'select=id,studio_id');

    expect(forUserA.status).toBe(200);
    expect(forUserB.status).toBe(200);
    expect(forUserA.body).toEqual([{id: seeded.projectAId, studio_id: seeded.studioAId}]);
    expect(forUserB.body).toEqual([{id: seeded.projectBId, studio_id: seeded.studioBId}]);
  });

  it('isolates documents and QA sessions by project membership', async () => {
    const userADocuments = await userSelect(seeded.userA, 'documents', 'select=id,project_id');
    const userBDocuments = await userSelect(seeded.userB, 'documents', 'select=id,project_id');
    const userASessions = await userSelect(seeded.userA, 'qa_sessions', 'select=id,project_id');
    const userBSessions = await userSelect(seeded.userB, 'qa_sessions', 'select=id,project_id');

    expect(userADocuments.status).toBe(200);
    expect(userBDocuments.status).toBe(200);
    expect(userASessions.status).toBe(200);
    expect(userBSessions.status).toBe(200);

    expect(userADocuments.body).toEqual([{id: seeded.documentAId, project_id: seeded.projectAId}]);
    expect(userBDocuments.body).toEqual([{id: seeded.documentBId, project_id: seeded.projectBId}]);
    expect(userASessions.body).toEqual([{id: seeded.qaSessionAId, project_id: seeded.projectAId}]);
    expect(userBSessions.body).toEqual([{id: seeded.qaSessionBId, project_id: seeded.projectBId}]);
  });

  it('rejects cross-studio insert attempts and hides foreign rows', async () => {
    const unauthorizedDocumentInsert = await userInsert(seeded.userA, 'documents', {
      project_id: seeded.projectBId,
      filename: 'forbidden.txt',
      mime_type: 'text/plain',
      status: 'uploaded',
      storage_path: `${seeded.studioBId}/${seeded.projectBId}/${seeded.documentBId}/forbidden.txt`,
    });

    const unauthorizedSessionInsert = await userInsert(seeded.userA, 'qa_sessions', {
      project_id: seeded.projectBId,
      title: 'Forbidden Session',
      created_by: seeded.userA.id,
    });

    const hiddenProjectSelect = await userSelect(
      seeded.userA,
      'projects',
      `select=id&id=eq.${encodeURIComponent(seeded.projectBId)}`,
    );

    expect([401, 403]).toContain(unauthorizedDocumentInsert.status);
    expect([401, 403]).toContain(unauthorizedSessionInsert.status);
    expect(hiddenProjectSelect.status).toBe(200);
    expect(hiddenProjectSelect.body).toEqual([]);
  });

  it('enforces storage path contract by project membership', async () => {
    const ownObject = await userSelectStorageObjects(
      seeded.userA,
      `select=name,bucket_id&bucket_id=eq.qa-documents&name=eq.${encodeURIComponent(seeded.storageObjectAPath)}`,
    );
    const foreignObject = await userSelectStorageObjects(
      seeded.userA,
      `select=name,bucket_id&bucket_id=eq.qa-documents&name=eq.${encodeURIComponent(seeded.storageObjectBPath)}`,
    );

    const crossStudioInsert = await userInsertStorageObject(seeded.userA, {
      bucket_id: 'qa-documents',
      name: `${seeded.studioBId}/${seeded.projectBId}/${seeded.documentBId}/forbidden.txt`,
      metadata: {'insert': 'forbidden'},
    });

    expect(ownObject.status).toBe(200);
    expect(ownObject.body).toEqual([{name: seeded.storageObjectAPath, bucket_id: 'qa-documents'}]);
    expect(foreignObject.status).toBe(200);
    expect(foreignObject.body).toEqual([]);
    expect([401, 403]).toContain(crossStudioInsert.status);
  });

  it('rejects child rows that reference mismatched project parents', async () => {
    const inconsistentQaMessageInsert = await userInsert(seeded.userA, 'qa_messages', {
      session_id: seeded.qaSessionBId,
      project_id: seeded.projectAId,
      role: 'user',
      content: 'mismatched session/project link',
      citations: [],
      partial_context: false,
      created_by: seeded.userA.id,
    });

    const inconsistentIngestionInsert = await userInsert(seeded.userA, 'ingestion_jobs', {
      document_id: seeded.documentBId,
      project_id: seeded.projectAId,
      status: 'queued',
      attempts: 0,
    });

    expect([400, 409]).toContain(inconsistentQaMessageInsert.status);
    expect([400, 409]).toContain(inconsistentIngestionInsert.status);
  });
});
