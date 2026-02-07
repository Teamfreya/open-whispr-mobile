const { Router } = require("express");
const multer = require("multer");
const { Readable } = require("stream");
const FormData = require("form-data");
const https = require("https");

const { logTranscription } = require("../lib/supabase");

const router = Router();

// In-memory storage — no disk I/O
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB — OpenAI's limit
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "audio/m4a",
      "audio/x-m4a",
      "audio/mp4",
      "audio/mpeg",
      "audio/wav",
      "audio/webm",
      "audio/ogg",
      "application/octet-stream",
    ];
    if (allowed.includes(file.mimetype) || file.originalname.match(/\.(m4a|mp3|mp4|wav|webm|ogg)$/i)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported audio format: ${file.mimetype}`));
    }
  },
});

/**
 * POST /api/transcribe
 * Multipart form: audio (file), language (string, optional), languages (string, optional)
 */
router.post("/", upload.single("audio"), async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "OPENAI_API_KEY not configured" });
  }

  if (!req.file) {
    return res.status(400).json({ error: "No audio file provided" });
  }

  try {
    const t0 = Date.now();
    console.log(`⏱️ [transcribe] Received ${(req.file.buffer.length / 1024).toFixed(0)}KB audio`);

    const form = new FormData();
    form.append("file", Readable.from(req.file.buffer), {
      filename: req.file.originalname || "audio.m4a",
      contentType: req.file.mimetype || "audio/m4a",
      knownLength: req.file.buffer.length,
    });
    form.append("model", "gpt-4o-mini-transcribe");

    // If a single language is specified, pass it to Whisper for better accuracy
    const language = req.body.language || "";
    if (language) {
      form.append("language", language);
    }

    // Pass prompt hint with learned words to improve transcription accuracy
    // The prompt helps Whisper recognize user-specific vocabulary
    const prompt = req.body.prompt || "";
    if (prompt) {
      form.append("prompt", prompt);
      console.log(`📚 [transcribe] Using prompt hint: ${prompt.substring(0, 100)}...`);
    }

    // Forward the request to OpenAI
    const responseData = await new Promise((resolve, reject) => {
      const options = {
        hostname: "api.openai.com",
        path: "/v1/audio/transcriptions",
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          ...form.getHeaders(),
        },
      };

      const request = https.request(options, (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => {
          const body = Buffer.concat(chunks).toString();
          if (response.statusCode >= 400) {
            reject(new Error(`OpenAI API error (${response.statusCode}): ${body}`));
          } else {
            try {
              resolve(JSON.parse(body));
            } catch {
              reject(new Error("Invalid JSON from OpenAI API"));
            }
          }
        });
      });

      request.on("error", reject);
      form.pipe(request);
    });

    console.log(`⏱️ [transcribe] OpenAI Whisper responded in ${Date.now() - t0}ms`);

    const text = responseData.text || "";
    const wordCount = text.split(/\s+/).filter(Boolean).length;

    // Fire-and-forget metadata log
    logTranscription({
      wordCount,
      language: req.body.language || null,
      languages: req.body.languages || null,
      success: true,
    });

    res.json({ text });
  } catch (err) {
    console.error("Transcription error:", err.message);

    logTranscription({
      wordCount: 0,
      language: req.body.language || null,
      languages: req.body.languages || null,
      success: false,
      error: err.message,
    });

    res.status(502).json({ error: "Transcription failed", details: err.message });
  }
});

module.exports = router;
