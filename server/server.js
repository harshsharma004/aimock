/**
 * server.js — Entry point for the AI Mock Interview Platform backend
 *
 * Responsibilities:
 *  - Load environment variables from .env
 *  - Connect to MongoDB via Mongoose
 *  - Configure Express middleware (JSON, CORS, logging)
 *  - Mount route handlers
 *  - Start the HTTP server
 */

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");
require("dotenv").config(); // Load .env into process.env

const interviewRoutes = require("./routes/interviewRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ──────────────────────────────────────────────────────────────

// Allow cross-origin requests from the React dev server (localhost:5173)
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:3000"],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// HTTP request logger (shows method, path, status, response time in dev)
app.use(morgan("dev"));

// ─── Routes ──────────────────────────────────────────────────────────────────

// All interview-related endpoints are prefixed with /api/interview
app.use("/api/interview", interviewRoutes);

// Health check — useful for quickly verifying the server is alive
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
// Catches any error passed via next(err) from route handlers
app.use((err, req, res, next) => {
  console.error("❌ Unhandled Error:", err.message);
  res.status(500).json({ success: false, message: err.message || "Server error" });
});

// ─── Database Connection ──────────────────────────────────────────────────────

const connectDB = async () => {
  // First, try connecting to the URI specified in .env (local or Atlas)
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 3000, // Fail fast if local MongoDB isn't running
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return;
  } catch (error) {
    console.warn("⚠️  Local MongoDB not available:", error.message);
    console.log("📦 Starting in-memory MongoDB (data resets on server restart)...");
  }

  // Fallback: spin up an in-memory MongoDB instance (no install required)
  try {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    const memServer = await MongoMemoryServer.create();
    const memUri = memServer.getUri();
    const conn = await mongoose.connect(memUri);
    console.log(`✅ In-Memory MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("❌ Failed to start in-memory MongoDB:", error.message);
    process.exit(1);
  }
};

// ─── Start Server ─────────────────────────────────────────────────────────────

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
});
