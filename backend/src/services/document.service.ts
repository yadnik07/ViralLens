
import { pool } from "./database.service";
import { createChunks } from "./chunk.service";
import { createEmbedding } from "./cloudflare.service";

interface SaveDocumentInput {
  userId: string;
  fileName: string;
  fileSize: number;
  pageTexts: string[];
  storageKey: string;
}

export async function saveDocument(input: SaveDocumentInput) {
  const chunks = createChunks(input.pageTexts);

  if (chunks.length === 0) {
    throw new Error("No readable document chunks found.");
  }

  const embeddings: number[][] = [];

  for (const chunk of chunks) {
    const embedding = await createEmbedding(
      chunk.text,
      "RETRIEVAL_DOCUMENT"
    );

    embeddings.push(embedding);
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const documentResult = await client.query(
      `INSERT INTO documents
        (user_id, name, storage_key, file_size, total_pages, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        input.userId,
        input.fileName,
        input.storageKey,
        input.fileSize,
        input.pageTexts.length,
        "processing",
      ]
    );

    const documentId = documentResult.rows[0].id;

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = embeddings[i];

      const chunkResult = await client.query(
        `INSERT INTO document_chunks
          (document_id, chunk_index, page_number, content)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [
          documentId,
          chunk.chunkIndex,
          chunk.pageNumber,
          chunk.text,
        ]
      );

      const chunkId = chunkResult.rows[0].id;
      const vectorValue = `[${embedding.join(",")}]`;

      await client.query(
        `INSERT INTO document_embeddings
          (chunk_id, embedding)
         VALUES ($1, $2::vector)`,
        [chunkId, vectorValue]
      );
    }

    await client.query(
      `UPDATE documents
       SET status = 'ready'
       WHERE id = $1 AND user_id = $2`,
      [documentId, input.userId]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return {
      documentId,
      chunksSaved: chunks.length,
      pages: input.pageTexts.length,
      status: "ready",
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }
    throw error;
  } finally {
    client.release();
  }
}

// Get only this user's documents
export async function listDocuments(userId: string) {
  const result = await pool.query(
    `SELECT
       d.id,
       d.name,
       d.file_size AS "fileSize",
       d.total_pages AS "totalPages",
       d.status,
       d.created_at AS "createdAt",
       COUNT(c.id)::int AS "totalChunks"
     FROM documents d
     LEFT JOIN document_chunks c
       ON c.document_id = d.id
     WHERE d.user_id = $1
     GROUP BY d.id
     ORDER BY d.created_at DESC`,
    [userId]
  );

  return result.rows;
}

// Get one document belonging to this user
export async function getDocumentById(
  id: string,
  userId: string
) {
  const result = await pool.query(
    `SELECT
       d.id,
       d.name,
       d.file_size AS "fileSize",
       d.total_pages AS "totalPages",
       d.status,
       d.created_at AS "createdAt",
       COUNT(c.id)::int AS "totalChunks"
     FROM documents d
     LEFT JOIN document_chunks c
       ON c.document_id = d.id
     WHERE d.id = $1 AND d.user_id = $2
     GROUP BY d.id`,
    [id, userId]
  );

  return result.rows[0] || null;
}

// Delete only this user's document
export async function deleteDocument(
  id: string,
  userId: string
) {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const documentResult = await client.query(
      `SELECT id, storage_key AS "storageKey"
       FROM documents
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [id, userId]
    );

    if (documentResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return null;
    }

    const storageKey: string | null =
      documentResult.rows[0].storageKey;

    await client.query(
      `DELETE FROM document_embeddings
       WHERE chunk_id IN (
         SELECT id FROM document_chunks
         WHERE document_id = $1
       )`,
      [id]
    );

    await client.query(
      `DELETE FROM document_chunks
       WHERE document_id = $1`,
      [id]
    );

    await client.query(
      `DELETE FROM documents
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return { id, storageKey };
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }
    throw error;
  } finally {
    client.release();
  }
}
