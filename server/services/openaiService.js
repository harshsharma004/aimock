/**
 * services/openaiService.js — OpenAI API integration layer
 *
 * This service encapsulates ALL interactions with the OpenAI API.
 * Keeping AI logic here (separate from controllers) makes it easy to:
 *  - Swap models without touching business logic
 *  - Write unit tests by mocking this module
 *  - Manage prompts in one place
 *
 * Functions exported:
 *  - generateQuestions(role)   → string[]
 *  - evaluateAnswer(question, answer) → { score: number, feedback: string }
 */

const OpenAI = require("openai");

// Initialize the OpenAI client — it automatically picks up OPENAI_API_KEY
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Helper: call ChatCompletions with consistent settings
const chat = async (systemPrompt, userPrompt) => {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini", // Cost-effective, fast, great for this use case
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.7, // Some creativity; 0 = deterministic, 1 = very creative
    max_tokens: 1000,
  });

  // Extract just the text content from the first completion choice
  return response.choices[0].message.content.trim();
};

// ─── Generate Interview Questions ─────────────────────────────────────────────

/**
 * generateQuestions
 * @param {string} role - The job role to tailor questions for
 * @returns {Promise<string[]>} - Array of 5 interview questions
 */
const generateQuestions = async (role, resumeText = "") => {
  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.includes("your_openai")) {
    console.log(`⚠️ No real OpenAI API key found. Using mock questions for ${role}.`);
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    let mockQuestions = [];
    if (resumeText) {
      mockQuestions.push(`I noticed from your uploaded resume that you have a specific technical background. How do those past experiences prepare you for a ${role} position?`);
    }

    const mockDb = {
      "Frontend Developer": [
        "Explain the Virtual DOM in React and how it improves performance compared to the real DOM.",
        "How would you optimize the loading time of a heavy web application?",
        "DSA Focus: Given a string, write a function to find the length of the longest substring without repeating characters. Explain your time and space complexity.",
        "What are the differences between CSS Grid and Flexbox, and when would you use each?",
        "Describe how you handle global state management in a large-scale application."
      ],
      "Backend Developer": [
        "How do you design a scalable microservices architecture? What are the common pitfalls?",
        "Explain the difference between SQL and NoSQL databases. When would you choose one over the other?",
        "DSA Focus: Write an algorithm to detect a cycle in a directed graph. Explain your approach.",
        "How do you secure a RESTful API against common vulnerabilities like SQL injection and XSS?",
        "Describe your approach to database indexing and query optimization for slow endpoints."
      ],
      "Full Stack Developer": [
        "How do you handle authentication and authorization securely across the entire stack (client to server)?",
        "Describe how you would implement Server-Side Rendering (SSR) versus Client-Side Rendering (CSR).",
        "DSA Focus: Given an array of integers, find the contiguous subarray with the largest sum (Kadane’s algorithm).",
        "Explain your workflow for deploying a full-stack application with CI/CD pipelines.",
        "How do you manage complex database schema migrations with zero downtime?"
      ],
      "Data Scientist": [
        "Explain the bias-variance tradeoff in machine learning and how you address it.",
        "How do you handle missing or heavily imbalanced data in a dataset?",
        "DSA Focus: Write a function to traverse a binary tree in zig-zag level order. Explain your approach.",
        "Describe your process for selecting the right evaluation metrics for a classification model.",
        "How do you deploy, monitor, and retrain a machine learning model in production?"
      ],
      "DevOps Engineer": [
        "Explain the concept of Infrastructure as Code (IaC) and describe your experience with it.",
        "How do you approach container orchestration with Kubernetes? Describe a complex deployment you managed.",
        "DSA Focus: Implement an LRU (Least Recently Used) cache structure. What data structures would you use?",
        "Describe your strategy for setting up comprehensive monitoring and alerting for a distributed system.",
        "How do you handle secrets management and implement zero-trust security in a CI/CD pipeline?"
      ],
      "HR / Behavioral": [
        "Tell me about a time you had to deal with a difficult team member. How did you handle the situation?",
        "Describe a situation where you had to adapt to a significant change at work. What was the outcome?",
        "How do you prioritize your tasks when you have multiple tight deadlines?",
        "Tell me about a time you made a mistake that affected your team. How did you take ownership and resolve it?",
        "Can you share an example of how you contributed to building a positive company culture?"
      ],
      "Product Manager": [
        "How do you prioritize features on a product roadmap when dealing with competing stakeholder requests?",
        "Describe a time you used data to drive a product decision that went against your intuition.",
        "How do you balance technical debt with the delivery of new features?",
        "Explain your process for conducting user research and synthesizing feedback into actionable product requirements.",
        "Tell me about a product launch that didn't go as planned. What did you learn?"
      ],
      "UI/UX Designer": [
        "Describe your process for creating a design system from scratch.",
        "How do you advocate for user-centered design when stakeholders prioritize business goals over usability?",
        "Walk me through your approach to conducting and analyzing usability testing.",
        "Explain the difference between UI and UX, and how they complement each other in your workflow.",
        "How do you handle accessible design (e.g., WCAG compliance) in your projects?"
      ]
    };

    const defaultQuestions = [
      `Can you describe a challenging project you worked on as a ${role} and how you overcame it?`,
      `What are the core technical skills a ${role} should possess to be successful?`,
      `DSA Focus: Write an algorithm to reverse a linked list and explain your approach.`,
      `Describe a time you had a technical disagreement with a team member. How did you resolve it?`,
      `Where do you see the technology in your field heading over the next 2-3 years?`
    ];

    const selectedMock = mockDb[role] || defaultQuestions;
    if (resumeText) {
       // Replace the first generic question with the resume-specific one
       return [mockQuestions[0], ...selectedMock.slice(1)];
    }
    return selectedMock;
  }
  // ───────────────────────────────────────────────────────────────────────────

  const systemPrompt = `You are an expert technical interviewer with 15+ years of experience.
Your task is to generate relevant, insightful interview questions for a given role.
Always respond with ONLY a valid JSON array of strings — no explanation, no markdown fences.
Example output: ["Question 1?", "Question 2?", "Question 3?", "Question 4?", "Question 5?"]`;

  let userPrompt = `Generate exactly 5 interview questions for the role: "${role}".
Mix technical and behavioral questions appropriate for this role.
Questions should vary in difficulty from intermediate to advanced.
Return ONLY the JSON array.`;

  if (resumeText) {
    userPrompt += `\n\nAdditionally, please tailor some of the questions based on the candidate's resume provided below. Ask about specific projects, skills, or experiences mentioned in the resume:\n\n--- RESUME START ---\n${resumeText}\n--- RESUME END ---`;
  }

  const rawContent = await chat(systemPrompt, userPrompt);

  // Parse the JSON array returned by the model
  // Remove any accidental markdown code fences (```json ... ```) if present
  const cleaned = rawContent.replace(/```json|```/g, "").trim();
  const questions = JSON.parse(cleaned);

  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("OpenAI returned an invalid questions format");
  }

  return questions;
};

// ─── Evaluate a Single Answer ─────────────────────────────────────────────────

/**
 * evaluateAnswer
 * @param {string} question - The interview question
 * @param {string} answer   - The candidate's answer
 * @returns {Promise<{ score: number, feedback: string }>}
 */
const evaluateAnswer = async (question, answer) => {
  // ─── MOCK FALLBACK (If no API key provided) ────────────────────────────────
  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.includes("your_openai")) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Simple naive scoring based on answer length for testing
    let mockScore = 5.0;
    let mockFeedback = "This is a decent attempt, but you could provide more specific technical details.";
    
    if (answer.trim().length > 100) {
      mockScore = 8.5;
      mockFeedback = "Great answer! You provided solid detail and demonstrated good understanding of the concept.";
    } else if (answer.trim().length < 10) {
      mockScore = 2.0;
      mockFeedback = "Your answer is too brief. Try to elaborate more and provide examples or context.";
    }

    return { score: mockScore, feedback: `(Mock Mode) ${mockFeedback}` };
  }
  // ───────────────────────────────────────────────────────────────────────────

  const systemPrompt = `You are a strict but fair technical interviewer evaluating a candidate's answer.
Score the answer on a scale of 0–10 (10 = perfect, 0 = completely wrong or no answer).
Provide constructive, specific feedback (2–4 sentences) explaining the score.
Always respond with ONLY valid JSON in this exact format:
{ "score": <number 0-10>, "feedback": "<string>" }
No markdown, no extra keys, no explanation outside the JSON.`;

  const userPrompt = `Interview Question: "${question}"

Candidate's Answer: "${answer}"

Evaluate this answer and respond with the JSON object.`;

  const rawContent = await chat(systemPrompt, userPrompt);

  // Clean and parse JSON
  const cleaned = rawContent.replace(/```json|```/g, "").trim();
  const result = JSON.parse(cleaned);

  // Validate the shape of the result
  if (
    typeof result.score !== "number" ||
    result.score < 0 ||
    result.score > 10 ||
    typeof result.feedback !== "string"
  ) {
    throw new Error("OpenAI returned an invalid evaluation format");
  }

  return {
    score: Math.round(result.score * 10) / 10, // Round to 1 decimal place
    feedback: result.feedback.trim(),
  };
};

module.exports = { generateQuestions, evaluateAnswer };
