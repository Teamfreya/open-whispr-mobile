const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

/**
 * Generate a short, readable referral code like "BLOOM3K".
 */
function generateReferralCode(name) {
  const prefix = (name || "AIVO")
    .replace(/[^a-zA-Z]/g, "")
    .substring(0, 4)
    .toUpperCase();
  const suffix = Math.random().toString(36).substring(2, 4).toUpperCase();
  const code = prefix + suffix;

  const users = readUsers();
  if (users.some((u) => u.referralCode === code)) {
    return code + Math.random().toString(36).substring(2, 3).toUpperCase();
  }
  return code;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2), "utf-8");
  }
}

function readUsers() {
  ensureDataDir();
  try {
    const raw = fs.readFileSync(USERS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeUsers(users) {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

/**
 * Find a user by their Apple subject ID (unique per user per app).
 */
function findByAppleId(appleUserId) {
  const users = readUsers();
  return users.find((u) => u.appleUserId === appleUserId) || null;
}

/**
 * Find a user by internal ID.
 */
function findById(id) {
  const users = readUsers();
  return users.find((u) => u.id === id) || null;
}

/**
 * Create or update a user from Apple Sign-In data.
 * Apple only sends the full name on the very first sign-in, so we merge.
 */
function upsert({ appleUserId, email, name }) {
  const users = readUsers();
  const idx = users.findIndex((u) => u.appleUserId === appleUserId);

  if (idx !== -1) {
    // Update — only overwrite fields that are non-empty
    if (email) users[idx].email = email;
    if (name) users[idx].name = name;
    // Backfill referralCode for existing users
    if (!users[idx].referralCode) {
      users[idx].referralCode = generateReferralCode(users[idx].name);
    }
    if (users[idx].referralCount === undefined) {
      users[idx].referralCount = 0;
    }
    // Backfill subscription fields
    if (!users[idx].plan) {
      users[idx].plan = "basic";
    }
    if (users[idx].subscriptionStatus === undefined) {
      users[idx].subscriptionStatus = null;
    }
    users[idx].updatedAt = new Date().toISOString();
    writeUsers(users);
    return users[idx];
  }

  // New user
  const { v4: uuidv4 } = require("uuid");
  const user = {
    id: uuidv4(),
    appleUserId,
    email: email || null,
    name: name || null,
    referralCode: generateReferralCode(name),
    referredBy: null,
    referralCount: 0,
    plan: "basic",
    subscriptionStatus: null,
    subscriptionExpiresAt: null,
    trialStartedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  users.push(user);
  writeUsers(users);
  return user;
}

/**
 * Delete a user by internal ID. Returns true if removed.
 */
function deleteById(id) {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return false;
  users.splice(idx, 1);
  writeUsers(users);
  return true;
}

/**
 * Find a user by their referral code (case-insensitive).
 */
function findByReferralCode(code) {
  const users = readUsers();
  return (
    users.find(
      (u) =>
        u.referralCode &&
        u.referralCode.toUpperCase() === code.toUpperCase()
    ) || null
  );
}

/**
 * Increment a user's referral count.
 */
function incrementReferralCount(userId) {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return false;
  users[idx].referralCount = (users[idx].referralCount || 0) + 1;
  users[idx].updatedAt = new Date().toISOString();
  writeUsers(users);
  return true;
}

/**
 * Set the referredBy field on a user.
 */
function setReferredBy(userId, referrerId) {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return false;
  users[idx].referredBy = referrerId;
  users[idx].updatedAt = new Date().toISOString();
  writeUsers(users);
  return true;
}

/**
 * Find all users referred by a specific user.
 * Returns array of { email, name, createdAt } for each referred user.
 */
function findReferredBy(userId) {
  const users = readUsers();
  return users
    .filter((u) => u.referredBy === userId)
    .map((u) => ({
      email: u.email,
      name: u.name,
      createdAt: u.createdAt,
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); // newest first
}

/**
 * Update a user's profile (name, etc).
 */
function updateProfile(userId, { name }) {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;

  if (name !== undefined) users[idx].name = name;
  users[idx].updatedAt = new Date().toISOString();

  writeUsers(users);
  return users[idx];
}

/**
 * Update a user's subscription status.
 */
function updateSubscription(userId, { plan, subscriptionStatus, subscriptionExpiresAt, trialStartedAt }) {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return false;

  if (plan !== undefined) users[idx].plan = plan;
  if (subscriptionStatus !== undefined) users[idx].subscriptionStatus = subscriptionStatus;
  if (subscriptionExpiresAt !== undefined) users[idx].subscriptionExpiresAt = subscriptionExpiresAt;
  if (trialStartedAt !== undefined) users[idx].trialStartedAt = trialStartedAt;
  users[idx].updatedAt = new Date().toISOString();

  writeUsers(users);
  return users[idx];
}

module.exports = {
  findByAppleId,
  findById,
  findByReferralCode,
  findReferredBy,
  upsert,
  deleteById,
  incrementReferralCount,
  setReferredBy,
  updateProfile,
  updateSubscription,
};
