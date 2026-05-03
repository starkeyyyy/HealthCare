const fs = require("fs");
const Tesseract = require("tesseract.js");
const { HfInference } = require("@huggingface/inference");
const doctors = require("../data/doctors.json");
const hospitals = require("../data/hospitals.json");

const hf = new HfInference("");

// Model used for text generation (medical analysis)
const TEXT_MODEL = "meta-llama/Meta-Llama-3-8B-Instruct";

/**
 * Call HF Inference API to analyze medical input and return structured JSON.
 */
async function analyzeWithHF(inputText) {
  const systemPrompt = `You are a medical triage assistant. Analyze patient input which is either extracted from a medical report or described symptoms.

Respond ONLY with valid JSON (no markdown, no code fences) in this exact format:
{
  "severity": "mild" | "moderate" | "severe",
  "condition": "short name of the detected condition",
  "message": "brief explanation of the analysis",
  "specialtiesNeeded": ["relevant medical specialty 1", "relevant medical specialty 2"],
  "dietChanges": ["diet recommendation 1", "diet recommendation 2"],
  "lifestyleChanges": ["lifestyle recommendation 1", "lifestyle recommendation 2"],
  "tips": ["general health tip 1", "general health tip 2"]
}

Rules:
- severity must be exactly one of: "mild", "moderate", "severe"
- For mild/moderate: focus on detailed diet and lifestyle recommendations that can help
- For severe: still include diet/lifestyle but emphasize that professional medical attention is needed
- specialties Needed MUST use standard titles like: "Cardiologist", "General Physician", "Dermatologist", "Pediatrician", "Endocrinologist", "Orthopedic", "ENT Specialist", "Neurologist", or "Surgeon".
- Provide at least 3 items each for dietChanges and lifestyleChanges
- Be specific and actionable in recommendations`;

  const response = await hf.chatCompletion({
    model: TEXT_MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: inputText },
    ],
    max_tokens: 600,
    temperature: 0.3,
  });

  const raw = response.choices[0].message.content.trim();

  // Extract JSON from the response (handle possible markdown wrapping)
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("AI did not return valid JSON");
  }

  return JSON.parse(jsonMatch[0]);
}

/**
 * Detect whether user input is casual/conversational vs a medical query.
 */
async function isConversational(text) {
  const trimmed = text.trim().toLowerCase();
  const greetings = ["hi", "hello", "hey", "good morning", "good evening", "good afternoon", "thanks", "thank you", "bye", "goodbye", "how are you", "what's up", "sup", "yo", "hii", "hiii"];
  if (greetings.some((g) => trimmed === g || trimmed.startsWith(g + " ") || trimmed.startsWith(g + "!"))) {
    return true;
  }
  // Short messages (< 4 words) with no medical keywords are likely conversational
  const words = trimmed.split(/\s+/);
  if (words.length <= 3) {
    const medicalKeywords = ["pain", "ache", "fever", "cough", "blood", "headache", "nausea", "vomit", "dizzy", "rash", "sore", "hurt", "swelling", "fatigue", "breathing", "chest", "heart", "stomach", "infection", "symptom", "diagnosis", "report", "doctor", "hospital", "medicine", "pregnant", "diabetes", "pressure", "cancer", "allergy"];
    if (!medicalKeywords.some((kw) => trimmed.includes(kw))) {
      return true;
    }
  }
  return false;
}

/**
 * Generate a friendly conversational reply using the same model.
 */
async function getChatReply(text) {
  const response = await hf.chatCompletion({
    model: TEXT_MODEL,
    messages: [
      {
        role: "system",
        content: "You are a friendly AI Health Assistant. The user is sending a casual/conversational message, not a medical query. Respond warmly and briefly. Remind them you can help with health questions, symptom analysis, or medical report scanning if they need it. Keep it to 1-2 sentences.",
      },
      { role: "user", content: text },
    ],
    max_tokens: 150,
    temperature: 0.7,
  });
  return response.choices[0].message.content.trim();
}

/**
 * Build the final response object based on AI analysis.
 * Keeps the demo format: status, message, tips, recommendations,
 * and conditionally doctors/hospitals.
 */
function buildResponse(analysis) {
  const severityMap = {
    mild: "Normal",
    moderate: "Caution",
    severe: "Critical",
  };

  const response = {
    status: severityMap[analysis.severity] || "Normal",
    severity: analysis.severity,
    condition: analysis.condition,
    message: analysis.message,
    tips: analysis.tips || [],
    recommendations: [],
    dietChanges: analysis.dietChanges || [],
    lifestyleChanges: analysis.lifestyleChanges || [],
    doctors: [],
    hospitals: [],
    contentHeader: "general",
  };

  if (analysis.severity === "mild" ) {
    // Lifestyle-solvable — focus on diet & lifestyle
    response.recommendations = [
      ...analysis.dietChanges,
      ...analysis.lifestyleChanges,
    ];
    response.contentHeader = "lifestyle";
  }

  if (analysis.severity === "severe" || analysis.severity === "moderate") {
    // Severe — show doctors and hospitals
    const specialties = (analysis.specialtiesNeeded || []).map((s) =>
      s.toLowerCase()
    );

    response.doctors = doctors.filter((d) =>
      specialties.some(
        (spec) =>
          d.specialty.toLowerCase().includes(spec) ||
          spec.includes(d.specialty.toLowerCase())
      )
    );

    // If no specialty match, return all doctors
    if (response.doctors.length === 0) {
      response.doctors = doctors;
    }

    response.hospitals = hospitals;

    response.recommendations = [
      "Seek immediate professional medical attention",
      ...analysis.dietChanges,
      ...analysis.lifestyleChanges,
    ];
    response.contentHeader = "both";
  }

  return response;
}

// ──────────────────────────────────────────
// POST /api/ai/suggest
// Accepts: { problem: "text describing symptoms" }
// ──────────────────────────────────────────
exports.suggest = async (req, res) => {
  console.log("[AI Suggest] Hit /api/ai/suggest");
  console.log("[AI Suggest] Body:", JSON.stringify(req.body));
  console.log("[AI Suggest] User:", req.user);
  const { problem } = req.body;
  if (!problem)
    return res
      .status(400)
      .json({ message: "Problem description is required" });

  try {
    // Check if the input is conversational (not a medical query)
    const conversational = await isConversational(problem);
    if (conversational) {
      console.log("[AI Suggest] Detected conversational input, generating chat reply");
      const chatReply = await getChatReply(problem);
      return res.json({
        status: "chat",
        message: chatReply,
        tips: [],
        recommendations: [],
        dietChanges: [],
        lifestyleChanges: [],
        doctors: [],
        hospitals: [],
        contentHeader: "chat",
      });
    }

    console.log("[AI Suggest] Calling HuggingFace API...");
    const analysis = await analyzeWithHF(problem);
    console.log("[AI Suggest] HF Response:", JSON.stringify(analysis));
    const response = buildResponse(analysis);
    console.log("[AI Suggest] Final response status:", response.status);
    res.json(response);
  } catch (err) {
    console.error("[AI Suggest] Error:", err.message, err.stack);
    res
      .status(500)
      .json({ message: "Failed to analyze symptoms. Please try again." });
  }
};

// ──────────────────────────────────────────
// POST /api/ai/analyze-report
// Accepts: reportText (body) OR reportFile (multipart image)
// ──────────────────────────────────────────
exports.analyzeReport = async (req, res) => {
  console.log("[AI Report] Hit /api/ai/analyze-report");
  console.log("[AI Report] Body keys:", Object.keys(req.body));
  console.log("[AI Report] File:", req.file ? { name: req.file.originalname, mimetype: req.file.mimetype, size: req.file.size } : "NONE");
  let reportText = req.body.reportText;
  const file = req.file;

  if (!reportText && !file) {
    console.warn("[AI Report] No report text or file provided");
    return res
      .status(400)
      .json({ message: "Report content or image is required" });
  }

  try {
    // Step 1: Extract text from image if uploaded
    if (file) {
      if (file.mimetype.startsWith("image/")) {
        const {
          data: { text },
        } = await Tesseract.recognize(file.path, "eng");
        reportText = text;
      }
      // Clean up file after parsing
      fs.unlinkSync(file.path);
    }

    if (!reportText || reportText.trim().length === 0) {
      return res
        .status(400)
        .json({ message: "Could not extract text from the report." });
    }

    // Step 2: Send extracted text to HF for analysis
    const analysis = await analyzeWithHF(reportText);

    // Step 3: Build structured response
    const response = buildResponse(analysis);
    res.json(response);
  } catch (err) {
    console.error("Report Analysis Error:", err);
    res.status(500).json({ message: "Failed to process the report." });
  }
};
