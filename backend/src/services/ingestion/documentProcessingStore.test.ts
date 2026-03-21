import {describe, expect, it, vi} from 'vitest';
import {AuthError} from '../../lib/auth/requireProjectAccess.js';
import {createDocumentProcessingStore} from './documentProcessingStore.js';

describe('documentProcessingStore.hasStorageObject', () => {
  it('uses storage.exists to check object presence', async () => {
    const exists = vi.fn().mockResolvedValue({data: true, error: null});
    const download = vi.fn();
    const requestClient = {
      from: vi.fn(),
      storage: {
        from: vi.fn().mockReturnValue({
          exists,
          download,
        }),
      },
    } as never;

    const store = createDocumentProcessingStore(requestClient);
    const result = await store.hasStorageObject('studio-a/project-a/doc-1/notes.txt');

    expect(result).toBe(true);
    expect(exists).toHaveBeenCalledWith('studio-a/project-a/doc-1/notes.txt');
    expect(download).not.toHaveBeenCalled();
  });

  it('returns false when storage.exists reports missing object', async () => {
    const exists = vi.fn().mockResolvedValue({data: false, error: null});
    const requestClient = {
      from: vi.fn(),
      storage: {
        from: vi.fn().mockReturnValue({
          exists,
          download: vi.fn(),
        }),
      },
    } as never;

    const store = createDocumentProcessingStore(requestClient);
    await expect(store.hasStorageObject('missing.txt')).resolves.toBe(false);
  });

  it('maps not-found style storage errors to false', async () => {
    const exists = vi.fn().mockResolvedValue({
      data: null,
      error: {message: 'Object not found'} as never,
    });
    const requestClient = {
      from: vi.fn(),
      storage: {
        from: vi.fn().mockReturnValue({
          exists,
          download: vi.fn(),
        }),
      },
    } as never;

    const store = createDocumentProcessingStore(requestClient);
    await expect(store.hasStorageObject('missing.txt')).resolves.toBe(false);
  });

  it('throws AuthError when storage.exists fails unexpectedly', async () => {
    const exists = vi.fn().mockResolvedValue({
      data: null,
      error: {message: 'permission denied'} as never,
    });
    const requestClient = {
      from: vi.fn(),
      storage: {
        from: vi.fn().mockReturnValue({
          exists,
          download: vi.fn(),
        }),
      },
    } as never;

    const store = createDocumentProcessingStore(requestClient);

    await expect(store.hasStorageObject('locked.txt')).rejects.toEqual(
      new AuthError(500, 'Failed to check storage object: permission denied'),
    );
  });
});
