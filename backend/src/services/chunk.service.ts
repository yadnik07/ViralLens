
export interface DocumentChunk {
  id: string;
  text: string;
  pageNumber: number;
  chunkIndex: number;
}

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 150;

export function createChunks(
  pageTexts: string[]
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];

  let chunkIndex = 0;

  pageTexts.forEach((pageText, pageIndex) => {
    const cleanText = pageText
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanText) return;

    let start = 0;

    while (start < cleanText.length) {
      const end = Math.min(
        start + CHUNK_SIZE,
        cleanText.length
      );

      const text = cleanText.slice(start, end).trim();

      if (text) {
        chunks.push({
          id: `${pageIndex + 1}-${chunkIndex}`,
          text,
          pageNumber: pageIndex + 1,
          chunkIndex,
        });

        chunkIndex++;
      }

      if (end === cleanText.length) break;

      start = end - CHUNK_OVERLAP;
    }
  });

  return chunks;
}
