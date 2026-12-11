
import { Router, Request, Response } from "express";
import { pool } from "../services/database.service";
import { searchDocuments } from "../services/search.service";
import { generateAnswer } from "../services/cloudflare.service";
import { authenticateToken } from "../middleware/auth.middleware";

const router = Router();

// Detect simple conversational messages that do not need PDF search.
function isCasualMessage(question: string): boolean {
  const normalized = question
    .toLowerCase()
    .trim()
    .replace(/[.!?,]+$/g, "");

  const casualPatterns = [
    /^(hi|hello|hey|hii|hiii|good morning|good afternoon|good evening)$/,
    /^(thank you|thanks|thankyou|thx|ty)$/,
    /^(you're welcome|welcome|okay|ok|alright|got it|understood)$/,
    /^(yes|yeah|yep|no|nope|hmm|hmmm)$/,
    /^(bye|goodbye|see you|take care)$/,
  ];

  return casualPatterns.some((pattern) => pattern.test(normalized));
}

// Backward-compatible usage endpoint.
router.get(
  "/usage",
  authenticateToken,
  async (_req: Request, res: Response) => {
    return res.json({
      success: true,
      unlimited: true,
      searchesLimit: null,
      searchesUsed: 0,
      searchesRemaining: null,
      resetAt: null,
    });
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
        message: "Please provide a valid question (maximum 2000 characters).",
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
    let stage = "account lookup";

    try {
      // Get the authenticated user's actual account name.
      const accountResult = await pool.query(
        `SELECT name FROM users WHERE id = $1 LIMIT 1`,
        [userId]
      );

      const accountName =
        typeof accountResult.rows[0]?.name === "string"
          ? accountResult.rows[0].name.trim()
          : "";

      // Casual conversation should not trigger irrelevant PDF search.
      const casualMessage = isCasualMessage(question);

      let results: Awaited<ReturnType<typeof searchDocuments>> = [];

      if (!casualMessage) {
        stage = "document search";

        results = await searchDocuments(
          question.trim(),
          5,
          userId,
          documentId
        );
      }

      const context = results
        .map(
          (item, index) =>
            `[Source ${index + 1} | Document: ${item.documentName} | Page: ${item.pageNumber}]\n${item.content}`
        )
        .join("\n\n");

      // Generate answer with account identity and relevant PDF context.
      stage = "Cloudflare answer generation";

      const answer = await generateAnswer(
        question.trim(),
        context,
        accountName
      );

      // Save conversation.
      stage = "save chat session";

      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      const sessionResult = await client.query(
        `INSERT INTO chat_sessions
          (user_id, document_id, title)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [userId, documentId || null, question.slice(0, 255)]
      );

      const sessionId = sessionResult.rows[0].id;

      await client.query(
        `INSERT INTO chat_messages
          (session_id, role, content)
         VALUES ($1, 'user', $2)`,
        [sessionId, question.trim()]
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

      await client.query("COMMIT");
      transactionStarted = false;

      return res.json({
        success: true,
        sessionId,
        question,
        answer,
        sources,
        unlimited: true,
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

      const errorMessage = apiError?.message || String(error);

      const statusMatch = errorMessage.match(
        /Cloudflare AI (?:request )?failed:\s*(\d{3})/i
      );

      const errorStatus = Number(
        apiError?.status ?? statusMatch?.[1]
      );

      if (stage === "Cloudflare answer generation" && errorStatus === 429) {
        return res.status(429).json({
          success: false,
          code: "CLOUDFLARE_RATE_LIMIT",
          message:
            "Cloudflare AI has reached its provider usage limit. Please try again later.",
        });
      }

      if (
        stage === "Cloudflare answer generation" &&
        [500, 502, 503, 504].includes(errorStatus)
      ) {
        return res.status(503).json({
          success: false,
          code: "CLOUDFLARE_TEMPORARILY_UNAVAILABLE",
          message:
            "ViralLens AI is temporarily unavailable. Please try again later.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to generate an answer. Please try again.",
      });
    } finally {
      client?.release();
    }
  }
);

export default router;
