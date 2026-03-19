import {beforeEach, describe, expect, it, vi} from 'vitest';

const parsePdfMock = vi.hoisted(() => vi.fn());

vi.mock('@cedrugs/pdf-parse', () => ({
  default: parsePdfMock,
}));

import {extractPdfText, extractUtf8Text} from './extractText.js';

describe('extractText', () => {
  beforeEach(() => {
    parsePdfMock.mockReset();
  });

  it('trims utf8 text payloads', () => {
    const bytes = new TextEncoder().encode('  hello world  ');

    expect(extractUtf8Text(bytes)).toBe('hello world');
  });

  it('extracts pdf text with the parser', async () => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    parsePdfMock.mockResolvedValue({text: '  PDF content  '});

    await expect(extractPdfText(bytes)).resolves.toBe('PDF content');
    expect(parsePdfMock).toHaveBeenCalledTimes(1);
    expect(parsePdfMock).toHaveBeenCalledWith(Buffer.from(bytes));
  });

  it('rejects empty parser output', async () => {
    parsePdfMock.mockResolvedValue({text: '   '});

    await expect(extractPdfText(new Uint8Array([5, 6, 7]))).rejects.toThrowError(
      /PDF extraction returned empty content/,
    );
  });
});
