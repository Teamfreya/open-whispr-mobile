const { Router } = require("express");
const https = require("https");

const { logTranscription } = require("../lib/supabase");

const router = Router();

/**
 * POST /api/process
 * Body: { text: string, systemPrompt: string }
 * Proxies to OpenAI chat completions (gpt-4o-mini).
 */
router.post("/", async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "OPENAI_API_KEY not configured" });
  }

  const { text, systemPrompt } = req.body || {};

  if (!text || typeof text !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'text' field" });
  }
  if (!systemPrompt || typeof systemPrompt !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'systemPrompt' field" });
  }

  try {
    const t0 = Date.now();
    console.log(`⏱️ [process] Received ${text.length} chars for mode processing`);

    const payload = JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: text },
      ],
      temperature: 0.3,
    });

    const responseData = await new Promise((resolve, reject) => {
      const options = {
        hostname: "api.openai.com",
        path: "/v1/chat/completions",
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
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
      request.write(payload);
      request.end();
    });

    console.log(`⏱️ [process] OpenAI gpt-4o-mini responded in ${Date.now() - t0}ms`);

    const content = responseData.choices?.[0]?.message?.content || "";
    const wordCount = content.split(/\s+/).filter(Boolean).length;

    logTranscription({
      wordCount,
      mode: "process",
      success: true,
    });

    res.json({ text: content });
  } catch (err) {
    console.error("Process error:", err.message);

    logTranscription({
      wordCount: 0,
      mode: "process",
      success: false,
      error: err.message,
    });

    res.status(502).json({ error: "Processing failed", details: err.message });
  }
});

module.exports = router;
