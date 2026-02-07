const { createClient } = require("@supabase/supabase-js");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase = null;

function getClient() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return null;
  }
  if (!supabase) {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
  }
  return supabase;
}

/**
 * Log transcription metadata (fire-and-forget, never throws).
 */
async function logTranscription({ wordCount, language, languages, mode, durationMs, success, error }) {
  const client = getClient();
  if (!client) return;

  try {
    await client.from("transcription_logs").insert({
      word_count: wordCount || 0,
      language: language || null,
      languages: languages || null,
      mode: mode || null,
      duration_ms: durationMs || null,
      success: success !== false,
      error: error || null,
    });
  } catch (err) {
    console.error("Supabase log error:", err.message);
  }
}

/**
 * Get aggregated stats for the admin endpoint.
 */
async function getStats() {
  const client = getClient();
  if (!client) return null;

  const { data, error } = await client.rpc("get_transcription_stats").single();
  if (error) {
    // Fallback: manual query
    const { data: logs } = await client
      .from("transcription_logs")
      .select("word_count, success, created_at");

    if (!logs) return null;

    const total = logs.length;
    const successful = logs.filter((l) => l.success).length;
    const totalWords = logs.reduce((sum, l) => sum + (l.word_count || 0), 0);
    const today = new Date().toISOString().split("T")[0];
    const todayCount = logs.filter((l) => l.created_at?.startsWith(today)).length;

    return { total, successful, failed: total - successful, totalWords, today: todayCount };
  }

  return data;
}

module.exports = { logTranscription, getStats };
