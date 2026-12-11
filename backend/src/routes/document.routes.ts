
import { Router, Request, Response } from "express";
import multer from "multer";
import { randomUUID } from "crypto";
import path from "path";
import { mkdirSync, unlink } from "fs";

import { extractPdfText } from "../services/pdf.service";

import {
  saveDocument,
  listDocuments,
  getDocumentById,
  deleteDocument,
} from "../services/document.service";

import {
  uploadPdf,
  deletePdf,
  readLocalPdf,
} from "../services/storage.service";

import { authenticateToken } from "../middleware/auth.middleware";

const router = Router();

const uploadDir = path.resolve(process.cwd(), "uploads");

mkdirSync(uploadDir, { recursive: true });

// Temporary local upload before sending PDF to Supabase
const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDir);
  },
  filename: (_req, _file, callback) => {
    callback(null, `${randomUUID()}.pdf`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (
      file.mimetype !== "application/pdf" ||
      path.extname(file.originalname).toLowerCase() !== ".pdf"
    ) {
      return callback(new Error("Only PDF files are allowed."));
    }

    callback(null, true);
  },
});

// Helper: remove temporary local file
function removeLocalFile(filePath: string): Promise<void> {
  return new Promise((resolve) => {
    unlink(filePath, (error) => {
      if (error && error.code !== "ENOENT") {
        console.error("Local PDF cleanup failed:", error);
      }

      resolve();
    });
  });
}

// =====================================
// Upload PDF - Authenticated user only
// =====================================

router.post(
  "/upload",
  authenticateToken,
  upload.single("file"),
  async (req: Request, res: Response) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a PDF file.",
      });
    }

    let remoteStorageKey: string | null = null;

    try {
      const userId = res.locals.userId as string;

      // 1. Extract text from temporary local PDF
      const extracted = await extractPdfText(req.file.path);

      // 2. Read PDF file
      const fileBuffer = await readLocalPdf(req.file.path);

      // 3. Generate private Supabase storage path
      const storageKey = `${userId}/${randomUUID()}.pdf`;

      // 4. Upload PDF to Supabase Storage
      remoteStorageKey = await uploadPdf(
        storageKey,
        fileBuffer
      );

      // 5. Save document details in Neon PostgreSQL
      const saved = await saveDocument({
        userId,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        pageTexts: extracted.pageTexts,
        storageKey: remoteStorageKey,
      });

      return res.status(201).json({
        success: true,
        message: "PDF uploaded and processed successfully.",
        document: {
          id: saved.documentId,
          name: req.file.originalname,
          pages: saved.pages,
          characters: extracted.characters,
          chunks: saved.chunksSaved,
          status: saved.status,
        },
      });
    } catch (error) {
      // Remove remote PDF if database saving or processing fails
      if (remoteStorageKey) {
        try {
          await deletePdf(remoteStorageKey);
        } catch (cleanupError) {
          console.error(
            "Supabase cleanup failed:",
            cleanupError
          );
        }
      }

      console.error("PDF processing failed:", error);

      return res.status(500).json({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "PDF processing failed.",
      });
    } finally {
      // Always remove temporary local PDF
      await removeLocalFile(req.file.path);
    }
  }
);

// =====================================
// Get logged-in user's documents
// =====================================

router.get(
  "/",
  authenticateToken,
  async (_req: Request, res: Response) => {
    try {
      const userId = res.locals.userId as string;

      const documents = await listDocuments(userId);

      return res.json({
        success: true,
        documents,
      });
    } catch (error) {
      console.error("Document listing failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch documents.",
      });
    }
  }
);

// =====================================
// Get single document
// =====================================

router.get(
  "/:id",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const documentId = String(req.params.id);
      const userId = res.locals.userId as string;

      const document = await getDocumentById(
        documentId,
        userId
      );

      if (!document) {
        return res.status(404).json({
          success: false,
          message: "Document not found.",
        });
      }

      return res.json({
        success: true,
        document,
      });
    } catch (error) {
      console.error("Document details failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch document details.",
      });
    }
  }
);

// =====================================
// Delete logged-in user's document
// =====================================

router.delete(
  "/:id",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const documentId = String(req.params.id);
      const userId = res.locals.userId as string;

      const deleted = await deleteDocument(
        documentId,
        userId
      );

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: "Document not found.",
        });
      }

      if (deleted.storageKey) {
        // New documents use Supabase paths: userId/filename.pdf
        if (deleted.storageKey.includes("/")) {
          try {
            await deletePdf(deleted.storageKey);
          } catch (storageError) {
            console.error(
              "Supabase PDF cleanup failed:",
              storageError
            );
          }
        } else {
          // Older documents may still use local uploads
          const filePath = path.join(
            uploadDir,
            path.basename(deleted.storageKey)
          );

          await removeLocalFile(filePath);
        }
      }

      return res.json({
        success: true,
        message: "Document deleted successfully.",
      });
    } catch (error) {
      console.error("Document deletion failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete document.",
      });
    }
  }
);

export default router;
