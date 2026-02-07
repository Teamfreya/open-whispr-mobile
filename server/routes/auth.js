const { Router } = require("express");
const jwt = require("jsonwebtoken");
const { createRemoteJWKSet, jwtVerify } = require("jose");
const userStore = require("../lib/userStore");
const { requireAuth } = require("../middleware/auth");

const router = Router();

// Forever-free promo codes — these grant permanent Pro access
const FOREVER_FREE_CODES = (process.env.FOREVER_FREE_CODES || "FOUNDER,AIVOFREE")
  .split(",")
  .map((c) => c.trim().toUpperCase())
  .filter(Boolean);

// Apple's public JWKS endpoint — cached by jose internally
const APPLE_JWKS = createRemoteJWKSet(
  new URL("https://appleid.apple.com/auth/keys")
);

/**
 * Helper: sign an internal JWT for the given user.
 */
function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET not configured");
  return jwt.sign(
    { sub: user.id, email: user.email },
    secret,
    { expiresIn: "30d" }
  );
}

/**
 * POST /api/auth/apple
 * Body: { identityToken, fullName?: { givenName, familyName }, email? }
 *
 * 1. Verify the Apple identity token (JWT signed by Apple).
 * 2. Upsert user in the JSON store.
 * 3. Return user + signed JWT.
 */
router.post("/apple", async (req, res) => {
  const { identityToken, fullName, email, referralCode } = req.body || {};

  if (!identityToken || typeof identityToken !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'identityToken'" });
  }

  try {
    // Verify the Apple-signed JWT
    const { payload } = await jwtVerify(identityToken, APPLE_JWKS, {
      issuer: "https://appleid.apple.com",
      // audience is your app's bundle ID — we accept any for flexibility;
      // in production you may want to lock this down via an env var.
    });

    const appleUserId = payload.sub; // unique Apple user ID
    if (!appleUserId) {
      return res.status(400).json({ error: "Token missing subject claim" });
    }

    // Build a display name from fullName (may be a string or an object)
    let name = null;
    if (fullName) {
      if (typeof fullName === "string") {
        name = fullName.trim() || null;
      } else {
        const parts = [fullName.givenName, fullName.familyName].filter(Boolean);
        if (parts.length) name = parts.join(" ");
      }
    }

    // Upsert user
    const user = userStore.upsert({
      appleUserId,
      email: email || payload.email || null,
      name,
    });

    // Check if the code is a forever-free promo code
    if (referralCode && FOREVER_FREE_CODES.includes(referralCode.trim().toUpperCase())) {
      if (!user.promoCode) {
        userStore.updateSubscription(user.id, {
          plan: "pro",
          subscriptionStatus: "promo",
        });
        user.plan = "pro";
        user.subscriptionStatus = "promo";
        user.promoCode = referralCode.trim().toUpperCase();
        // Persist promo code on user record
        const users = require("../lib/userStore");
        const allUsers = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "data", "users.json"), "utf-8"));
        const idx = allUsers.findIndex((u) => u.id === user.id);
        if (idx !== -1) {
          allUsers[idx].promoCode = user.promoCode;
          require("fs").writeFileSync(require("path").join(__dirname, "..", "data", "users.json"), JSON.stringify(allUsers, null, 2), "utf-8");
        }
      }
    }
    // Handle referral code (only for users not yet referred, and not a promo code)
    else if (referralCode && !user.referredBy) {
      const referrer = userStore.findByReferralCode(referralCode);
      if (referrer && referrer.id !== user.id) {
        userStore.setReferredBy(user.id, referrer.id);
        userStore.incrementReferralCount(referrer.id);
      }
    }

    const token = signToken(user);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        referralCode: user.referralCode,
        referralCount: user.referralCount || 0,
        plan: user.plan || "basic",
        promoCode: user.promoCode || null,
        subscriptionStatus: user.subscriptionStatus || null,
        subscriptionExpiresAt: user.subscriptionExpiresAt || null,
      },
      token,
    });
  } catch (err) {
    console.error("Apple auth error:", err.message);
    if (err.code === "ERR_JWT_EXPIRED") {
      return res.status(401).json({ error: "Apple identity token expired" });
    }
    if (err.code?.startsWith("ERR_JW")) {
      return res.status(401).json({ error: "Invalid Apple identity token" });
    }
    res.status(500).json({ error: "Authentication failed", details: err.message });
  }
});

/**
 * POST /api/auth/me
 * Requires: Authorization: Bearer <token>
 * Returns the current user.
 */
router.post("/me", requireAuth, (req, res) => {
  const { id, email, name, referralCode, referralCount, plan, promoCode, subscriptionStatus, subscriptionExpiresAt } = req.user;
  res.json({
    user: {
      id, email, name, referralCode,
      referralCount: referralCount || 0,
      plan: plan || "basic",
      promoCode: promoCode || null,
      subscriptionStatus: subscriptionStatus || null,
      subscriptionExpiresAt: subscriptionExpiresAt || null,
    },
  });
});

/**
 * PATCH /api/auth/profile
 * Requires: Authorization: Bearer <token>
 * Body: { name?: string }
 * Updates the user's profile (currently just display name).
 */
router.patch("/profile", requireAuth, (req, res) => {
  const { name } = req.body || {};

  if (name !== undefined && typeof name !== "string") {
    return res.status(400).json({ error: "Invalid name" });
  }

  const trimmedName = name?.trim() || null;
  const updated = userStore.updateProfile(req.user.id, { name: trimmedName });

  if (!updated) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json({
    user: {
      id: updated.id,
      email: updated.email,
      name: updated.name,
      referralCode: updated.referralCode,
      referralCount: updated.referralCount || 0,
      plan: updated.plan || "basic",
      promoCode: updated.promoCode || null,
      subscriptionStatus: updated.subscriptionStatus || null,
      subscriptionExpiresAt: updated.subscriptionExpiresAt || null,
    },
  });
});

/**
 * DELETE /api/auth/account
 * Requires: Authorization: Bearer <token>
 * Deletes the authenticated user's account.
 */
router.delete("/account", requireAuth, (req, res) => {
  const deleted = userStore.deleteById(req.user.id);
  if (!deleted) {
    return res.status(404).json({ error: "User not found" });
  }
  res.json({ success: true });
});

module.exports = router;
