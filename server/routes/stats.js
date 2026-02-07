const { Router } = require("express");
const { getStats } = require("../lib/supabase");

const router = Router();

/**
 * GET /api/stats
 * Protected by a simple admin key in the query string.
 * Usage: GET /api/stats?key=YOUR_ADMIN_KEY
 */
router.get("/", async (req, res) => {
  const adminKey = process.env.ADMIN_KEY;
  if (!adminKey || req.query.key !== adminKey) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const stats = await getStats();
  if (!stats) {
    return res.status(503).json({ error: "Stats unavailable (Supabase not configured)" });
  }

  res.json(stats);
});

module.exports = router;
