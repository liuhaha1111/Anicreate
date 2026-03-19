export interface ChunkTextOptions {
  maxChunkChars?: number;
}

const DEFAULT_MAX_CHUNK_CHARS = 800;

function normalizeParagraphs(input: string) {
  return input
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/g)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function splitParagraph(paragraph: string, maxChunkChars: number) {
  if (paragraph.length <= maxChunkChars) {
    return [paragraph];
  }

  const words = paragraph.split(' ');
  const chunks: string[] = [];
  let currentChunk = '';

  for (const word of words) {
    const nextChunk = currentChunk ? `${currentChunk} ${word}` : word;
    if (nextChunk.length < maxChunkChars || !currentChunk) {
      currentChunk = nextChunk;
      continue;
    }

    chunks.push(currentChunk);
    currentChunk = word;
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}

export function chunkText(input: string, options: ChunkTextOptions = {}) {
  const maxChunkChars = options.maxChunkChars ?? DEFAULT_MAX_CHUNK_CHARS;

  return normalizeParagraphs(input).flatMap((paragraph) => splitParagraph(paragraph, maxChunkChars));
}
