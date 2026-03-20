import {afterEach, describe, expect, it, vi} from 'vitest';
import {createOpenAiChatProvider} from './openaiChatProvider.js';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json'},
  });
}

describe('createOpenAiChatProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends chat completions request with expected endpoint and payload shape', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        choices: [{message: {content: '{"answer":"ok"}'}}],
      }),
    );
    vi.stubGlobal('fetch', fetchFn);

    const provider = createOpenAiChatProvider({
      apiKey: 'test-key',
      baseUrl: 'https://api.example.test/v1/',
    });

    const result = await provider.complete({
      model: 'gpt-4.1-mini',
      messages: [
        {role: 'system', content: 'You are grounded.'},
        {role: 'user', content: 'Question'},
      ],
      temperature: 0.2,
    });

    expect(result).toEqual({content: '{"answer":"ok"}'});
    expect(fetchFn).toHaveBeenCalledTimes(1);

    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.example.test/v1/chat/completions');
    expect(init.method).toBe('POST');

    const headers = new Headers(init.headers);
    expect(headers.get('Authorization')).toBe('Bearer test-key');
    expect(headers.get('Content-Type')).toBe('application/json');

    const payload = JSON.parse(String(init.body)) as {
      model: string;
      messages: Array<{role: string; content: string}>;
      temperature: number;
    };
    expect(payload).toEqual({
      model: 'gpt-4.1-mini',
      messages: [
        {role: 'system', content: 'You are grounded.'},
        {role: 'user', content: 'Question'},
      ],
      temperature: 0.2,
    });
  });

  it('parses structured API errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({error: {message: 'quota exceeded'}}, 429)),
    );

    const provider = createOpenAiChatProvider({apiKey: 'test-key'});

    await expect(
      provider.complete({
        model: 'gpt-4.1-mini',
        messages: [{role: 'user', content: 'Question'}],
      }),
    ).rejects.toThrowError(/quota exceeded/);
  });

  it('falls back to raw text for non-json error responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response('upstream timeout', {
          status: 504,
          headers: {'Content-Type': 'text/plain'},
        }),
      ),
    );

    const provider = createOpenAiChatProvider({apiKey: 'test-key'});

    await expect(
      provider.complete({
        model: 'gpt-4.1-mini',
        messages: [{role: 'user', content: 'Question'}],
      }),
    ).rejects.toThrowError(/upstream timeout/);
  });

  it('fails when completion content is missing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          choices: [{message: {content: null}}],
        }),
      ),
    );

    const provider = createOpenAiChatProvider({apiKey: 'test-key'});

    await expect(
      provider.complete({
        model: 'gpt-4.1-mini',
        messages: [{role: 'user', content: 'Question'}],
      }),
    ).rejects.toThrowError(/did not return text content/);
  });
});
