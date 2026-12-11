
import { pool } from "./database.service";
import { createEmbedding } from "./cloudflare.service";

export interface SearchResult {
  documentId: string;
  documentName: string;
  chunkId: string;
  chunkIndex: number;
  pageNumber: number;
  content: string;
  similarity: number;
}

export async function searchDocuments(
  question: string,
  topK = 5,
  userId: string,
  documentId?: string
): Promise<SearchResult[]> {
  if (!question.trim()) {
    throw new Error("Search question cannot be empty.");
  }

  if (!userId) {
    throw new Error("User authentication required.");
  }

  // Generate query embedding
  const queryEmbedding = await createEmbedding(
    question,
    "RETRIEVAL_QUERY"
  );

  const vectorValue = `[${queryEmbedding.join(",")}]`;

  const result = await pool.query(
    `
    SELECT
      d.id AS "documentId",
      d.name AS "documentName",
      c.id AS "chunkId",
      c.chunk_index AS "chunkIndex",
      c.page_number AS "pageNumber",
      c.content AS content,
      1 - (e.embedding <=> $1::vector) AS similarity

    FROM document_embeddings e

    INNER JOIN document_chunks c
      ON c.id = e.chunk_id

    INNER JOIN documents d
      ON d.id = c.document_id

    WHERE d.status = 'ready'
      AND d.user_id = $3
      AND ($4::uuid IS NULL OR d.id = $4::uuid)

    ORDER BY e.embedding <=> $1::vector

    LIMIT $2
    `,
    [vectorValue, topK, userId, documentId || null]
  );

  return result.rows as SearchResult[];
}
