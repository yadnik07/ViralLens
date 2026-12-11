
import "dotenv/config";
import express from "express";
import cors from "cors";

import documentRoutes from "./routes/document.routes";
import { checkDatabaseConnection } from "./services/database.service";
import chatRoutes from "./routes/chat.routes";
import authRoutes from "./routes/auth.routes";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = [
  "http://localhost:3000",
  "https://virallens-app.netlify.app",
  process.env.FRONTEND_URL,
].filter(Boolean) as string[];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "ViralLens API is running!",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "healthy",
    service: "ViralLens Backend",
  });
});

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

app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/chat", chatRoutes);

app.listen(PORT, () => {
  console.log(`ViralLens server running on port ${PORT}`);
});

process.on("SIGTERM", async () => {
  console.log("Shutting down ViralLens server...");
  process.exit(0);
});
