const { Router } = require("express");
const { requireAuth } = require("../middleware/auth");
const userStore = require("../lib/userStore");

const router = Router();

// Shared secret for RevenueCat webhook validation
const REVENUECAT_WEBHOOK_SECRET = process.env.REVENUECAT_WEBHOOK_SECRET || "";

/**
 * POST /api/subscription/webhook
 * RevenueCat server-to-server notification handler.
 */
router.post("/webhook", (req, res) => {
  // Validate webhook auth header
  const authHeader = req.headers["authorization"];
  if (REVENUECAT_WEBHOOK_SECRET && authHeader !== `Bearer ${REVENUECAT_WEBHOOK_SECRET}`) {
    console.warn("Subscription webhook: invalid auth");
    return res.status(401).json({ error: "Unauthorized" });
  }

  const event = req.body;
  if (!event || !event.event) {
    return res.status(400).json({ error: "Invalid webhook payload" });
  }

  const { type } = event.event;
  const appUserId = event.event.app_user_id;
  const expiresAt = event.event.expiration_at_ms
    ? new Date(event.event.expiration_at_ms).toISOString()
    : null;

  console.log(`Subscription webhook: ${type} for user ${appUserId}`);

  if (!appUserId) {
    return res.status(400).json({ error: "Missing app_user_id" });
  }

  // Find user by ID (RevenueCat app_user_id matches our user ID)
  const user = userStore.findById(appUserId);
  if (!user) {
    console.warn(`Subscription webhook: user ${appUserId} not found`);
    // Still return 200 so RevenueCat doesn't retry
    return res.json({ success: true, warning: "User not found" });
  }

  // Never downgrade users with a forever-free promo code
  const isPromoUser = !!user.promoCode;

  switch (type) {
    case "INITIAL_PURCHASE":
    case "RENEWAL":
    case "UNCANCELLATION":
      userStore.updateSubscription(user.id, {
        plan: "pro",
        subscriptionStatus: "active",
        subscriptionExpiresAt: expiresAt,
      });
      break;

    case "CANCELLATION":
      // User cancelled but still has access until expiry
      userStore.updateSubscription(user.id, {
        subscriptionStatus: isPromoUser ? "promo" : "cancelled",
        subscriptionExpiresAt: expiresAt,
      });
      break;

    case "EXPIRATION":
      if (!isPromoUser) {
        userStore.updateSubscription(user.id, {
          plan: "basic",
          subscriptionStatus: "expired",
          subscriptionExpiresAt: expiresAt,
        });
      }
      break;

    case "BILLING_ISSUE":
      userStore.updateSubscription(user.id, {
        subscriptionStatus: "billing_issue",
      });
      break;

    case "PRODUCT_CHANGE":
      // Handle plan changes if we add more tiers later
      break;

    default:
      console.log(`Subscription webhook: unhandled event type ${type}`);
  }

  res.json({ success: true });
});

/**
 * GET /api/subscription/status
 * Returns current subscription info for the authenticated user.
 */
router.get("/status", requireAuth, (req, res) => {
  const user = req.user;
  res.json({
    plan: user.plan || "basic",
    subscriptionStatus: user.subscriptionStatus || null,
    subscriptionExpiresAt: user.subscriptionExpiresAt || null,
    trialStartedAt: user.trialStartedAt || null,
  });
});

module.exports = router;
