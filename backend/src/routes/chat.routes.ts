
import { Router, Request, Response } from "express";
import { pool } from "../services/database.service";
import { searchDocuments } from "../services/search.service";
import { generateAnswer } from "../services/gemini.service";
import { authenticateToken } from "../middleware/auth.middleware";

const router = Router();

const DAILY_SEARCH_LIMIT = 3;

// Get logged-in user's AI search usage
router.get(
  "/usage",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const userId = res.locals.userId as string;

      const result = await pool.query(
        `SELECT
           COUNT(*)::int AS used,
           MIN(created_at) AS oldest_search
         FROM ai_search_usage
         WHERE user_id = $1
           AND created_at > NOW() - INTERVAL '24 hours'`,
        [userId]
      );

      const used = Number(result.rows[0].used);
      const oldestSearch = result.rows[0].oldest_search;

      const resetAt = oldestSearch
        ? new Date(
            new Date(oldestSearch).getTime() + 24 * 60 * 60 * 1000
          ).toISOString()
        : null;

      return res.json({
        success: true,
        searchesLimit: DAILY_SEARCH_LIMIT,
        searchesUsed: used,
        searchesRemaining: Math.max(0, DAILY_SEARCH_LIMIT - used),
        resetAt,
      });
    } catch (error) {
      console.error("SEARCH USAGE ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load search usage.",
      });
    }
  }
);

router.post(
  "/ask",
  authenticateToken,
  async (req: Request, res: Response) => {
    const { question, documentId } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a valid question (maximum 2000 characters).",
      });
    }

    if (
      documentId !== undefined &&
      (typeof documentId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          documentId
        ))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID.",
      });
    }

    const userId = res.locals.userId as string;

    let client: import("pg").PoolClient | undefined;
    let transactionStarted = false;
    let stage = "database connection";

    try {
      client = await pool.connect();

      stage = "search limit transaction";

      await client.query("BEGIN");
      transactionStarted = true;

      // Prevent simultaneous requests from exceeding the user's limit.
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtext($1))",
        [userId]
      );

      const usageResult = await client.query(
        `SELECT
           COUNT(*)::int AS used,
           MIN(created_at) AS oldest_search
         FROM ai_search_usage
         WHERE user_id = $1
           AND created_at > NOW() - INTERVAL '24 hours'`,
        [userId]
      );

      const searchesUsed = Number(usageResult.rows[0].used);

      if (searchesUsed >= DAILY_SEARCH_LIMIT) {
        const resetAt = new Date(
          new Date(usageResult.rows[0].oldest_search).getTime() +
            24 * 60 * 60 * 1000
        );

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(429).json({
          success: false,
          code: "USER_SEARCH_LIMIT_REACHED",
          message:
            "You have used all 3 free AI searches. Please try again when your next search becomes available.",
          searchesLimit: DAILY_SEARCH_LIMIT,
          searchesUsed,
          searchesRemaining: 0,
          resetAt: resetAt.toISOString(),
        });
      }

      stage = "document search";

      const results = await searchDocuments(
        question.trim(),
        5,
        userId,
        documentId
      );

      if (results.length === 0) {
        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message:
            "No relevant document content found in your documents. Your search credit has not been deducted.",
        });
      }

      const context = results
        .map(
          (item, index) =>
            `[Source ${index + 1} | Document: ${item.documentName} | Page: ${item.pageNumber}]\n${item.content}`
        )
        .join("\n\n");

      stage = "Gemini answer generation";

      const answer = await generateAnswer(question, context);

      stage = "save chat session";

      const sessionResult = await client.query(
        `INSERT INTO chat_sessions
          (user_id, document_id, title)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [userId, documentId || null, question.slice(0, 255)]
      );

      const sessionId = sessionResult.rows[0].id;

      await client.query(
        `INSERT INTO chat_messages (session_id, role, content)
         VALUES ($1, 'user', $2)`,
        [sessionId, question]
      );

      const sources = results.map((item) => ({
        documentId: item.documentId,
        documentName: item.documentName,
        chunkId: item.chunkId,
        pageNumber: item.pageNumber,
        similarity: Number(item.similarity),
      }));

      await client.query(
        `INSERT INTO chat_messages
          (session_id, role, content, sources)
         VALUES ($1, 'assistant', $2, $3::jsonb)`,
        [sessionId, answer, JSON.stringify(sources)]
      );

      stage = "record successful AI search";

      // Deduct one search only after a successful Gemini answer.
      await client.query(
        `INSERT INTO ai_search_usage (user_id)
         VALUES ($1)`,
        [userId]
      );

      const updatedUsage = await client.query(
        `SELECT
           COUNT(*)::int AS used,
           MIN(created_at) AS oldest_search
         FROM ai_search_usage
         WHERE user_id = $1
           AND created_at > NOW() - INTERVAL '24 hours'`,
        [userId]
      );

      const updatedUsed = Number(updatedUsage.rows[0].used);

      const resetAt = new Date(
        new Date(updatedUsage.rows[0].oldest_search).getTime() +
          24 * 60 * 60 * 1000
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.json({
        success: true,
        sessionId,
        question,
        answer,
        sources,
        searchesLimit: DAILY_SEARCH_LIMIT,
        searchesUsed: updatedUsed,
        searchesRemaining: Math.max(
          0,
          DAILY_SEARCH_LIMIT - updatedUsed
        ),
        resetAt: resetAt.toISOString(),
      });
    } catch (error) {
      console.error(`CHAT ERROR at stage: ${stage}`);
      console.error(error);

      if (client && transactionStarted) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Rollback failed:", rollbackError);
        }
      }

      const apiError = error as {
        status?: number;
        code?: number;
        message?: string;
      };

      const errorStatus = Number(apiError?.status ?? apiError?.code);

      if (
        stage === "Gemini answer generation" &&
        (errorStatus === 429 ||
          apiError?.message?.includes("RESOURCE_EXHAUSTED"))
      ) {
        return res.status(429).json({
          success: false,
          code: "GEMINI_QUOTA_EXHAUSTED",
          message:
            "Gemini AI daily limit has been reached. Please try again after the Google quota resets. Your search credit has not been deducted.",
        });
      }

      if (
        stage === "Gemini answer generation" &&
        (errorStatus === 503 ||
          apiError?.message?.includes("UNAVAILABLE"))
      ) {
        return res.status(503).json({
          success: false,
          code: "GEMINI_TEMPORARILY_UNAVAILABLE",
          message:
            "Gemini AI is temporarily unavailable. Please try again later. Your search credit has not been deducted.",
        });
      }

      return res.status(500).json({
        success: false,
        message:
          "Unable to generate an answer. Your search credit has not been deducted.",
      });
    } finally {
      client?.release();
    }
  }
);

export default router;
