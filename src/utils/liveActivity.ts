/**
 * Live Activity controller for Aivo
 * Shows word count on the lock screen during active recording sessions
 */

import { NativeModules, Platform } from 'react-native';

const { LiveActivityController } = NativeModules;

// Track if we have an active Live Activity
let isActivityRunning = false;
let lastUpdateTime = 0;
const UPDATE_THROTTLE_MS = 1000; // Only update once per second max

export const LiveActivity = {
    /**
     * Start a new Live Activity for a recording session
     * @param sessionId Unique identifier for this session
     * @returns Activity ID if successful, null if failed
     */
    start: async (sessionId: string): Promise<string | null> => {
        if (Platform.OS !== 'ios') return null;
        if (!LiveActivityController) {
            console.log('🎬 LiveActivityController not available');
            return null;
        }

        try {
            const activityId = await LiveActivityController.startActivity(sessionId);
            isActivityRunning = true;
            lastUpdateTime = Date.now();
            console.log('🎬 Live Activity started:', activityId);
            return activityId;
        } catch (error: any) {
            console.log('🎬 Failed to start Live Activity:', error.message);
            return null;
        }
    },

    /**
     * Update the Live Activity with new word count
     * Throttled to once per second to avoid excessive updates
     * @param wordCount Current word count
     * @param isActive Whether the session is actively recording
     */
    update: (wordCount: number, isActive: boolean) => {
        if (Platform.OS !== 'ios') return;
        if (!LiveActivityController) return;
        if (!isActivityRunning) return;

        // Throttle updates
        const now = Date.now();
        if (now - lastUpdateTime < UPDATE_THROTTLE_MS) {
            return;
        }
        lastUpdateTime = now;

        LiveActivityController.updateActivity(wordCount, isActive)
            .catch((err: Error) => console.log('🎬 Update failed:', err.message));
    },

    /**
     * End the Live Activity
     * Safe to call multiple times - will only end once
     */
    end: async (): Promise<void> => {
        if (Platform.OS !== 'ios') return;
        if (!LiveActivityController) return;

        // Guard: Don't spam end calls if already ended
        if (!isActivityRunning) return;

        try {
            isActivityRunning = false; // Set BEFORE calling to prevent re-entry
            await LiveActivityController.endActivity();
            console.log('🎬 Live Activity ended');
        } catch (error: any) {
            console.log('🎬 Failed to end Live Activity:', error.message);
        }
    },

    /**
     * Check if a Live Activity is currently active
     */
    isActive: async (): Promise<boolean> => {
        if (Platform.OS !== 'ios') return false;
        if (!LiveActivityController) return false;

        try {
            return await LiveActivityController.isActivityActive();
        } catch {
            return false;
        }
    },

    /**
     * Force update (bypasses throttle)
     * Use sparingly for important state changes
     */
    forceUpdate: async (wordCount: number, isActive: boolean): Promise<void> => {
        if (Platform.OS !== 'ios') return;
        if (!LiveActivityController) return;
        if (!isActivityRunning) return;

        lastUpdateTime = Date.now();
        try {
            await LiveActivityController.updateActivity(wordCount, isActive);
        } catch (err: any) {
            console.log('🎬 Force update failed:', err.message);
        }
    }
};
