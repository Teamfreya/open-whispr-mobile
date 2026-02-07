// API utility for communicating with the Aivo backend
// All API calls to OpenAI are proxied through the backend for security

import AsyncStorage from '@react-native-async-storage/async-storage';

// Backend URL - change this to your deployed server URL
const API_BASE_URL = __DEV__
    ? 'http://localhost:3000'
    : 'https://aivo-server-production.up.railway.app'; // TODO: Update with actual production URL

const AUTH_TOKEN_KEY = 'aivo_auth_token';
const AUTH_USER_KEY = 'aivo_auth_user';
const CACHED_NAME_KEY = 'aivo_cached_name';

export interface AivoUser {
    id: string;
    email: string;
    name: string;
    appleId: string;
    createdAt: string;
    referralCode?: string;
    referralCount?: number;
    plan?: 'basic' | 'pro';
    promoCode?: string | null;
    subscriptionStatus?: 'active' | 'trial' | 'expired' | 'cancelled' | 'promo' | null;
    subscriptionExpiresAt?: string | null;
}

// ─── Token Management ───

export async function getAuthToken(): Promise<string | null> {
    return AsyncStorage.getItem(AUTH_TOKEN_KEY);
}

export async function setAuthToken(token: string): Promise<void> {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
}

export async function clearAuth(): Promise<void> {
    await AsyncStorage.multiRemove([AUTH_TOKEN_KEY, AUTH_USER_KEY]);
}

export async function getStoredUser(): Promise<AivoUser | null> {
    const json = await AsyncStorage.getItem(AUTH_USER_KEY);
    return json ? JSON.parse(json) : null;
}

export async function setStoredUser(user: AivoUser): Promise<void> {
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

// ─── Auth API ───

export async function signInWithApple(params: {
    identityToken: string;
    fullName?: { givenName?: string | null; familyName?: string | null } | null;
    email?: string | null;
    referralCode?: string;
}): Promise<{ user: AivoUser; token: string }> {
    // Build name from Apple credential, or fall back to cached name
    let nameToSend: string | undefined;
    if (params.fullName) {
        const parts = [params.fullName.givenName, params.fullName.familyName].filter(Boolean);
        if (parts.length) {
            nameToSend = parts.join(' ');
            // Cache for future sign-ins (Apple only provides name on first auth)
            await AsyncStorage.setItem(CACHED_NAME_KEY, nameToSend);
        }
    }
    if (!nameToSend) {
        const cached = await AsyncStorage.getItem(CACHED_NAME_KEY);
        if (cached) nameToSend = cached;
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/apple`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            identityToken: params.identityToken,
            fullName: nameToSend,
            email: params.email,
            referralCode: params.referralCode || undefined,
        }),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Sign in failed' }));
        throw new Error(error.error || 'Sign in failed');
    }

    const data = await response.json();
    await setAuthToken(data.token);
    await setStoredUser(data.user);
    // Cache name from server response too
    if (data.user?.name) {
        await AsyncStorage.setItem(CACHED_NAME_KEY, data.user.name);
    }
    return data;
}

export async function getCurrentUser(): Promise<AivoUser | null> {
    const token = await getAuthToken();
    if (!token) return null;

    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });

        if (!response.ok) {
            if (response.status === 401) {
                await clearAuth();
                return null;
            }
            throw new Error('Failed to get user');
        }

        const data = await response.json();
        await setStoredUser(data.user);
        return data.user;
    } catch {
        // Return cached user if network fails
        return getStoredUser();
    }
}

export async function deleteAccount(): Promise<void> {
    const token = await getAuthToken();
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/api/auth/account`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
    });

    if (!response.ok) {
        throw new Error('Failed to delete account');
    }

    await clearAuth();
}

export async function signOut(): Promise<void> {
    await clearAuth();
}

export async function updateProfile(params: { name?: string }): Promise<AivoUser> {
    const token = await getAuthToken();
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(params),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Update failed' }));
        throw new Error(error.error || 'Update failed');
    }

    const data = await response.json();
    await setStoredUser(data.user);
    // Cache name locally too
    if (data.user?.name) {
        await AsyncStorage.setItem(CACHED_NAME_KEY, data.user.name);
    }
    return data.user;
}

// ─── Transcription API ───

export async function transcribeAudio(
    audioUri: string,
    language: string,
    languages: string,
    promptHint?: string
): Promise<string> {
    const formData = new FormData();
    formData.append('audio', {
        uri: audioUri,
        type: 'audio/m4a',
        name: 'recording.m4a',
    } as any);
    formData.append('language', language);
    formData.append('languages', languages);

    // Pass learned words as prompt hint to improve transcription accuracy
    if (promptHint) {
        formData.append('prompt', promptHint);
    }

    const response = await fetch(`${API_BASE_URL}/api/transcribe`, {
        method: 'POST',
        body: formData,
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });

    if (!response.ok) {
        throw new Error(`Transcription failed: ${response.status}`);
    }

    const data = await response.json();
    return data.text || '';
}

// ─── Mode Processing API ───

export async function processText(text: string, systemPrompt: string): Promise<string> {
    if (!systemPrompt || systemPrompt.trim() === '') {
        return text;
    }

    const response = await fetch(`${API_BASE_URL}/api/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, systemPrompt }),
    });

    if (!response.ok) {
        console.error('Process API error:', response.status);
        return text; // Fallback to original text
    }

    const data = await response.json();
    return data.text || text;
}

// ─── Referral API ───

export interface ReferredUser {
    email: string;
    name: string | null;
    createdAt: string;
}

export interface ReferralStats {
    referralCode: string;
    referralCount: number;
    referralLink: string;
    userName: string;
    referredUsers: ReferredUser[];
}

export async function getReferralStats(): Promise<ReferralStats> {
    const token = await getAuthToken();
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/api/referral/stats`, {
        headers: { 'Authorization': `Bearer ${token}` },
    });

    if (!response.ok) {
        throw new Error('Failed to get referral stats');
    }

    return response.json();
}

export async function validateReferralCode(code: string): Promise<{ valid: boolean; referrerName?: string }> {
    const response = await fetch(`${API_BASE_URL}/api/referral/validate/${encodeURIComponent(code)}`);
    return response.json();
}

// ─── Subscription API ───

export async function getServerSubscriptionStatus(): Promise<{
    plan: 'basic' | 'pro';
    subscriptionStatus: string | null;
    subscriptionExpiresAt: string | null;
}> {
    const token = await getAuthToken();
    if (!token) return { plan: 'basic', subscriptionStatus: null, subscriptionExpiresAt: null };

    try {
        const response = await fetch(`${API_BASE_URL}/api/subscription/status`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });

        if (!response.ok) {
            return { plan: 'basic', subscriptionStatus: null, subscriptionExpiresAt: null };
        }

        return response.json();
    } catch {
        return { plan: 'basic', subscriptionStatus: null, subscriptionExpiresAt: null };
    }
}
