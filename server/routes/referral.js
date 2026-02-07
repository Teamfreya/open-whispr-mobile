const { Router } = require("express");
const userStore = require("../lib/userStore");
const { requireAuth } = require("../middleware/auth");

const router = Router();

/**
 * GET /api/referral/stats
 * Requires: Authorization: Bearer <token>
 * Returns the authenticated user's referral code, count, link, and list of referred users.
 */
router.get("/stats", requireAuth, (req, res) => {
  const { id, referralCode, referralCount, name } = req.user;
  const referredUsers = userStore.findReferredBy(id);
  res.json({
    referralCode: referralCode || null,
    referralCount: referralCount || 0,
    referralLink: referralCode
      ? `https://aivolabs.eu/r/${referralCode}`
      : null,
    userName: name || "Aivo User",
    referredUsers: referredUsers || [],
  });
});

/**
 * GET /api/referral/validate/:code
 * Public endpoint — validates a referral code and returns the referrer's name.
 */
router.get("/validate/:code", (req, res) => {
  const { code } = req.params;
  const referrer = userStore.findByReferralCode(code);
  if (!referrer) {
    return res.status(404).json({ valid: false, error: "Invalid referral code" });
  }
  res.json({ valid: true, referrerName: referrer.name || "An Aivo user" });
});

module.exports = router;
