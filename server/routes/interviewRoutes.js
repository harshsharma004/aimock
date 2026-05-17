/**
 * routes/interviewRoutes.js — Express router for all /api/interview endpoints
 *
 * Route Map:
 *  POST  /api/interview/start       → Start a new interview session
 *  POST  /api/interview/evaluate    → Submit answers for AI evaluation
 *  GET   /api/interview/history     → Get all completed interviews (dashboard)
 *  GET   /api/interview/:id         → Get a specific interview by ID
 */

const express = require("express");
const multer = require("multer");
const router = express.Router();

// Configure multer to use memory storage (we don't need to save the file to disk, just read its buffer)
const upload = multer({ storage: multer.memoryStorage() });

// Import controller functions
const {
  startInterview,
  evaluateInterview,
  getHistory,
  getInterview,
} = require("../controllers/interviewController");

// ─── Route Definitions ────────────────────────────────────────────────────────

// Start a new interview session with AI-generated questions (now supports optional PDF resume upload)
router.post("/start", upload.single("resume"), startInterview);

// Submit user answers for AI scoring and feedback
router.post("/evaluate", evaluateInterview);

// Get all past completed interviews (for dashboard)
// NOTE: This must be defined BEFORE /:id to avoid "history" being treated as an ID
router.get("/history", getHistory);

// Get a single interview by its MongoDB ObjectId
router.get("/:id", getInterview);

module.exports = router;
