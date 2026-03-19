import parsePdf from '@cedrugs/pdf-parse';

const textDecoder = new TextDecoder();

export function extractUtf8Text(bytes: Uint8Array) {
  return textDecoder.decode(bytes).trim();
}

export async function extractPdfText(bytes: Uint8Array) {
  const result = await parsePdf(Buffer.from(bytes));
  const extracted = result.text?.trim() ?? '';

  if (!extracted) {
    throw new Error('PDF extraction returned empty content');
  }

  return extracted;
}
