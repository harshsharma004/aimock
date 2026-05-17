/**
 * controllers/interviewController.js — Request handlers for interview operations
 *
 * Controllers are responsible for:
 *  1. Parsing and validating HTTP request data
 *  2. Calling the appropriate service functions (AI, DB)
 *  3. Returning a consistent JSON response
 *
 * They do NOT contain business logic — that lives in services/openaiService.js
 *
 * Exported functions:
 *  - startInterview   (POST /api/interview/start)
 *  - evaluateInterview (POST /api/interview/evaluate)
 *  - getHistory       (GET  /api/interview/history)
 *  - getInterview     (GET  /api/interview/:id)
 */

const Interview = require("../models/Interview");
const { generateQuestions, evaluateAnswer } = require("../services/openaiService");
const pdfParse = require("pdf-parse");

// ─── POST /api/interview/start ────────────────────────────────────────────────
/**
 * startInterview
 * Body: { role: string }
 * Response: { success, interviewId, role, questions }
 *
 * Flow:
 *  1. Validate that "role" is provided
 *  2. Ask OpenAI to generate 5 questions for that role
 *  3. Save a new Interview document to MongoDB
 *  4. Return the questions + interview ID to the frontend
 */
const startInterview = async (req, res) => {
  try {
    const { role } = req.body;

    // Input validation
    if (!role || role.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Role is required to start an interview",
      });
    }

    let resumeText = "";
    if (req.file) {
      console.log("📄 Resume file uploaded, parsing PDF...");
      try {
        const pdfData = await pdfParse(req.file.buffer);
        resumeText = pdfData.text.replace(/\n\s*\n/g, '\n').substring(0, 3000); // Limit context length
        console.log(`✅ Resume parsed successfully (${resumeText.length} chars)`);
      } catch (err) {
        console.error("❌ Failed to parse PDF resume:", err.message);
        // We do not fail the request; we simply proceed without resume text
      }
    }

    console.log(`📋 Generating questions for role: ${role}`);

    // Call AI service to generate questions
    const questions = await generateQuestions(role.trim(), resumeText);

    // Create and persist a new interview session in MongoDB
    const interview = await Interview.create({
      role: role.trim(),
      resumeText,
      questions,
      answers: [],
      status: "in-progress",
    });

    console.log(`✅ Interview created with ID: ${interview._id}`);

    // Return the interview context to the frontend
    res.status(201).json({
      success: true,
      interviewId: interview._id,
      role: interview.role,
      questions: interview.questions,
    });
  } catch (error) {
    console.error("❌ Error in startInterview:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to start interview: " + error.message,
    });
  }
};

// ─── POST /api/interview/evaluate ────────────────────────────────────────────
/**
 * evaluateInterview
 * Body: { interviewId: string, answers: [{ question, answer }] }
 * Response: { success, interviewId, answers, overallScore }
 *
 * Flow:
 *  1. Validate input
 *  2. Find the interview session in MongoDB
 *  3. For each answer, call OpenAI for evaluation (score + feedback)
 *  4. Calculate the overall average score
 *  5. Save results back to MongoDB
 *  6. Return full evaluation to frontend
 */
const evaluateInterview = async (req, res) => {
  try {
    const { interviewId, answers } = req.body;

    // Validate required fields
    if (!interviewId) {
      return res.status(400).json({ success: false, message: "interviewId is required" });
    }
    if (!answers || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: "answers array is required" });
    }

    // Find the existing interview session
    const interview = await Interview.findById(interviewId);
    if (!interview) {
      return res.status(404).json({ success: false, message: "Interview session not found" });
    }

    console.log(`🔍 Evaluating ${answers.length} answers for interview: ${interviewId}`);

    // Evaluate each answer concurrently using Promise.all for speed
    const evaluatedAnswers = await Promise.all(
      answers.map(async ({ question, answer }) => {
        // Handle empty answers gracefully
        if (!answer || answer.trim() === "") {
          return {
            question,
            answer: "(No answer provided)",
            score: 0,
            feedback:
              "No answer was provided. Try to always attempt an answer — partial credit is possible.",
          };
        }

        // Get AI evaluation
        const evaluation = await evaluateAnswer(question, answer.trim());
        return {
          question,
          answer: answer.trim(),
          score: evaluation.score,
          feedback: evaluation.feedback,
        };
      })
    );

    // Calculate the average score across all answers (rounded to 1 decimal)
    const totalScore = evaluatedAnswers.reduce((sum, a) => sum + a.score, 0);
    const overallScore = Math.round((totalScore / evaluatedAnswers.length) * 10) / 10;

    // Persist the evaluation results into the interview document
    interview.answers = evaluatedAnswers;
    interview.overallScore = overallScore;
    interview.status = "completed";
    await interview.save();

    console.log(`✅ Evaluation complete. Overall score: ${overallScore}/10`);

    res.status(200).json({
      success: true,
      interviewId: interview._id,
      role: interview.role,
      answers: evaluatedAnswers,
      overallScore,
    });
  } catch (error) {
    console.error("❌ Error in evaluateInterview:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to evaluate interview: " + error.message,
    });
  }
};

// ─── GET /api/interview/history ───────────────────────────────────────────────
/**
 * getHistory
 * Response: { success, interviews: [...] }
 *
 * Returns all completed interview sessions, sorted newest first.
 * Used to power the Dashboard page.
 */
const getHistory = async (req, res) => {
  try {
    const interviews = await Interview.find({ status: "completed" })
      .select("role overallScore createdAt questions") // Only send fields needed for the list
      .sort({ createdAt: -1 }) // Newest first
      .limit(50); // Prevent huge payloads

    res.status(200).json({
      success: true,
      count: interviews.length,
      interviews,
    });
  } catch (error) {
    console.error("❌ Error in getHistory:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch history" });
  }
};

// ─── GET /api/interview/:id ───────────────────────────────────────────────────
/**
 * getInterview
 * Params: id — MongoDB ObjectId
 * Response: { success, interview }
 *
 * Returns a single complete interview document by ID.
 * Used by the Result page to re-display past results.
 */
const getInterview = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({ success: false, message: "Interview not found" });
    }

    res.status(200).json({ success: true, interview });
  } catch (error) {
    console.error("❌ Error in getInterview:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch interview" });
  }
};

module.exports = { startInterview, evaluateInterview, getHistory, getInterview };
