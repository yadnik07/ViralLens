
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { DocumentChunk } from "./chunk.service";

interface StoredVector {
  documentId: string;
  documentName: string;
  chunkId: string;
  chunkIndex: number;
  pageNumber: number;
  text: string;
  embedding: number[];
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "vector-store.json");

async function readStore(): Promise<StoredVector[]> {
  try {
    const data = await readFile(STORE_PATH, "utf-8");
    return JSON.parse(data) as StoredVector[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw error;
  }
}

export async function saveDocumentVectors(
  documentId: string,
  documentName: string,
  chunks: DocumentChunk[],
  embeddings: number[][]
): Promise<void> {
  if (chunks.length !== embeddings.length) {
    throw new Error("Chunks and embeddings count do not match.");
  }

  await mkdir(DATA_DIR, { recursive: true });

  const existing = await readStore();

  // Replace previous vectors for the same document
  const filtered = existing.filter(
    (item) => item.documentId !== documentId
  );

  const records: StoredVector[] = chunks.map((chunk, index) => ({
    documentId,
    documentName,
    chunkId: chunk.id,
    chunkIndex: chunk.chunkIndex,
    pageNumber: chunk.pageNumber,
    text: chunk.text,
    embedding: embeddings[index],
  }));

  await writeFile(
    STORE_PATH,
    JSON.stringify([...filtered, ...records], null, 2),
    "utf-8"
  );
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return -1;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) return -1;

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function searchRelevantChunks(
  queryEmbedding: number[],
  topK = 5,
  documentId?: string
): Promise<StoredVector[]> {
  const records = await readStore();

  return records
    .filter((item) => !documentId || item.documentId === documentId)
    .map((item) => ({
      ...item,
      score: cosineSimilarity(queryEmbedding, item.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export async function deleteDocumentVectors(
  documentId: string
): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });

  const records = await readStore();

  const filtered = records.filter(
    (item) => item.documentId !== documentId
  );

  await writeFile(
    STORE_PATH,
    JSON.stringify(filtered, null, 2),
    "utf-8"
  );
}
