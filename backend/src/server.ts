import "dotenv/config";
import "dotenv/config";
import express from "express";
import cors from "cors";

import documentRoutes from "./routes/document.routes";
import { checkDatabaseConnection } from "./services/database.service";
import chatRoutes from "./routes/chat.routes";
import authRoutes from "./routes/auth.routes";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
  })
);

app.use(express.json({ limit: "2mb" }));

// Root API
app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "ViralLens API is running!",
  });
});

// Backend health check
app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "healthy",
    service: "ViralLens Backend",
  });
});

// PostgreSQL health check
app.get("/api/db-health", async (_req, res) => {
  try {
    await checkDatabaseConnection();

    return res.json({
      success: true,
      database: "connected",
      provider: "Neon PostgreSQL",
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    return res.status(500).json({
      success: false,
      database: "disconnected",
      message: "Database connection failed",
    });
  }
});

// Document APIs
// Authentication APIs
app.use("/api/auth", authRoutes);

// Document APIs
app.use("/api/documents", documentRoutes);

// Chat APIs
app.use("/api/chat", chatRoutes);
// Start server
app.listen(PORT, () => {
  console.log(`ViralLens server running on port ${PORT}`);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("Shutting down ViralLens server...");
  process.exit(0);
});
