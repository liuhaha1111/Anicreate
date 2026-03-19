import {describe, expect, it} from 'vitest';
import {chunkText} from './chunkText.js';

describe('chunkText', () => {
  it('chunks markdown deterministically', () => {
    const markdown = '# Title\n\nThis is the first section for chunking.\n\nSecond section has more words and should be split.';

    expect(chunkText(markdown, {maxChunkChars: 40})).toEqual([
      '# Title',
      'This is the first section for chunking.',
      'Second section has more words and',
      'should be split.',
    ]);
    expect(chunkText(markdown, {maxChunkChars: 40})).toEqual([
      '# Title',
      'This is the first section for chunking.',
      'Second section has more words and',
      'should be split.',
    ]);
  });

  it('chunks plain text deterministically', () => {
    const text = 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda';

    expect(chunkText(text, {maxChunkChars: 25})).toEqual([
      'alpha beta gamma delta',
      'epsilon zeta eta theta',
      'iota kappa lambda',
    ]);
  });
});

