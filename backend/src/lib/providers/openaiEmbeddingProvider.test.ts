import {afterEach, describe, expect, it, vi} from 'vitest';
import {createOpenAiEmbeddingProvider} from './openaiEmbeddingProvider.js';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json'},
  });
}

describe('createOpenAiEmbeddingProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends embedding request with expected endpoint and payload shape', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        data: [{embedding: [0.1, 0.2]}, {embedding: [0.3, 0.4]}],
      }),
    );
    vi.stubGlobal('fetch', fetchFn);

    const provider = createOpenAiEmbeddingProvider({
      apiKey: 'test-key',
      baseUrl: 'https://api.example.test/v1/',
    });

    const result = await provider.embed({
      model: 'text-embedding-3-small',
      inputs: ['alpha', 'beta'],
    });

    expect(result).toEqual({vectors: [[0.1, 0.2], [0.3, 0.4]]});
    expect(fetchFn).toHaveBeenCalledTimes(1);

    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.example.test/v1/embeddings');
    expect(init.method).toBe('POST');

    const headers = new Headers(init.headers);
    expect(headers.get('Authorization')).toBe('Bearer test-key');
    expect(headers.get('Content-Type')).toBe('application/json');

    const payload = JSON.parse(String(init.body)) as {
      model: string;
      input: string[];
    };
    expect(payload).toEqual({
      model: 'text-embedding-3-small',
      input: ['alpha', 'beta'],
    });
  });

  it('parses structured API errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({error: {message: 'invalid api key'}}, 401)),
    );

    const provider = createOpenAiEmbeddingProvider({apiKey: 'test-key'});

    await expect(
      provider.embed({
        model: 'text-embedding-3-small',
        inputs: ['alpha'],
      }),
    ).rejects.toThrowError(/invalid api key/);
  });

  it('fails when embedding rows are missing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          data: [{embedding: [0.1, 0.2]}, {}],
        }),
      ),
    );

    const provider = createOpenAiEmbeddingProvider({apiKey: 'test-key'});

    await expect(
      provider.embed({
        model: 'text-embedding-3-small',
        inputs: ['alpha', 'beta'],
      }),
    ).rejects.toThrowError(/missing embedding payload/i);
  });

  it('fails when response size does not match input size', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          data: [{embedding: [0.1, 0.2]}],
        }),
      ),
    );

    const provider = createOpenAiEmbeddingProvider({apiKey: 'test-key'});

    await expect(
      provider.embed({
        model: 'text-embedding-3-small',
        inputs: ['alpha', 'beta'],
      }),
    ).rejects.toThrowError(/size mismatch/);
  });
});
