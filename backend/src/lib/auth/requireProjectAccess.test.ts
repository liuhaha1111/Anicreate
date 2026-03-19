import {describe, expect, it} from 'vitest';
import {AuthError, requireProjectAccess} from './requireProjectAccess.js';
import {requireUser} from './requireUser.js';

interface ProjectRow {
  id: string;
  studio_id: string;
}

function createRequest(authorization?: string) {
  const headers = new Map<string, string>();
  if (authorization) {
    headers.set('authorization', authorization);
  }

  return {
    header(name: string) {
      return headers.get(name.toLowerCase());
    },
  };
}

function createAdminClientStub(
  projects: ProjectRow[],
  memberships: Array<{studio_id: string; user_id: string}>,
) {
  return {
    auth: {
      getUser: async (token: string) => {
        if (token === 'token-member-a') {
          return {data: {user: {id: 'user-a'}}, error: null};
        }

        if (token === 'token-member-b') {
          return {data: {user: {id: 'user-b'}}, error: null};
        }

        return {data: {user: null}, error: {message: 'invalid token'}};
      },
    },
    from(table: string) {
      if (table === 'projects') {
        let projectId = '';
        return {
          select() {
            return {
              eq(column: string, value: string) {
                if (column === 'id') {
                  projectId = value;
                }

                return {
                  maybeSingle: async () => {
                    const project = projects.find((item) => item.id === projectId) ?? null;
                    return {data: project, error: null};
                  },
                };
              },
            };
          },
        };
      }

      if (table === 'studio_members') {
        const filters: Record<string, string> = {};
        return {
          select() {
            return {
              eq(column: string, value: string) {
                filters[column] = value;
                return this;
              },
              maybeSingle: async () => {
                const membership =
                  memberships.find(
                    (item) => item.studio_id === filters.studio_id && item.user_id === filters.user_id,
                  ) ?? null;

                return {data: membership, error: null};
              },
            };
          },
        };
      }

      throw new Error(`Unsupported table: ${table}`);
    },
  };
}

describe('requireProjectAccess', () => {
  it('allows access for a valid project member', async () => {
    const adminClient = createAdminClientStub(
      [{id: 'project-a', studio_id: 'studio-a'}],
      [{studio_id: 'studio-a', user_id: 'user-a'}],
    );

    const result = await requireProjectAccess(createRequest('Bearer token-member-a'), 'project-a', {
      getAdminClient: () => adminClient as never,
      createRequestClient: (accessToken) => ({accessToken}) as never,
    });

    expect(result.project.id).toBe('project-a');
    expect(result.project.studioId).toBe('studio-a');
    expect(result.user.id).toBe('user-a');
    expect(result.requestClient).toMatchObject({accessToken: 'token-member-a'});
  });

  it('rejects when the user is not a member of the project studio', async () => {
    const adminClient = createAdminClientStub([{id: 'project-a', studio_id: 'studio-a'}], []);

    await expect(
      requireProjectAccess(createRequest('Bearer token-member-a'), 'project-a', {
        getAdminClient: () => adminClient as never,
        createRequestClient: () => ({}) as never,
      }),
    ).rejects.toMatchObject({statusCode: 403});
  });

  it('rejects users from a different studio', async () => {
    const adminClient = createAdminClientStub(
      [{id: 'project-a', studio_id: 'studio-a'}],
      [{studio_id: 'studio-b', user_id: 'user-b'}],
    );

    await expect(
      requireProjectAccess(createRequest('Bearer token-member-b'), 'project-a', {
        getAdminClient: () => adminClient as never,
        createRequestClient: () => ({}) as never,
      }),
    ).rejects.toMatchObject({statusCode: 403});
  });
});

describe('requireUser', () => {
  it('extracts bearer token and validates user via auth.getUser(jwt)', async () => {
    const calls: string[] = [];
    const adminClient = {
      auth: {
        getUser: async (jwt: string) => {
          calls.push(jwt);
          return {data: {user: {id: 'user-a'}}, error: null};
        },
      },
    };

    const context = await requireUser(createRequest('Bearer token-member-a'), {
      getAdminClient: () => adminClient as never,
      createRequestClient: (accessToken) => ({accessToken}) as never,
    });

    expect(calls).toEqual(['token-member-a']);
    expect(context.user.id).toBe('user-a');
    expect(context.requestClient).toMatchObject({accessToken: 'token-member-a'});
  });

  it('rejects missing bearer token', async () => {
    await expect(
      requireUser(createRequest(undefined), {
        getAdminClient: () => ({}) as never,
        createRequestClient: () => ({}) as never,
      }),
    ).rejects.toBeInstanceOf(AuthError);
  });
});
