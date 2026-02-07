import { NativeModules, NativeEventEmitter, Platform, EmitterSubscription } from 'react-native';

const { BackgroundAudioRecorder: NativeRecorder } = NativeModules;

// Log whether the module is available on startup
console.log('🎤 BackgroundAudioRecorder available:', !!NativeRecorder);
if (!NativeRecorder && Platform.OS === 'ios') {
    console.warn('⚠️ BackgroundAudioRecorder not found - native module may not be added to Xcode project');
}

// Event emitter for receiving native events
const eventEmitter = NativeRecorder ? new NativeEventEmitter(NativeRecorder) : null;

export interface TranscribeRequest {
    actionId: string;
    path: string;
}

export interface RecordingResult {
    success: boolean;
    path?: string;
}

export interface SessionState {
    category: string;
    mode: string;
    isOtherAudioPlaying: boolean;
    isSessionActive: boolean;
    isRecording: boolean;
    backgroundTaskActive: boolean;
}

export const BackgroundAudioRecorder = {
    isAvailable(): boolean {
        return Platform.OS === 'ios' && !!NativeRecorder;
    },

    async startRecording(): Promise<RecordingResult> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            console.log('🎤 startRecording failed - module not available');
            return { success: false };
        }
        try {
            console.log('🎤 Starting native background recording...');
            const result = await NativeRecorder.startRecording();
            console.log('🎤 startRecording result:', result);
            return result;
        } catch (err) {
            console.error('🎤 startRecording error:', err);
            return { success: false };
        }
    },

    async stopRecording(): Promise<RecordingResult> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            console.log('🎤 stopRecording failed - module not available');
            return { success: false };
        }
        try {
            console.log('🎤 Stopping native background recording...');
            const result = await NativeRecorder.stopRecording();
            console.log('🎤 stopRecording result:', result);
            return result;
        } catch (err) {
            console.error('🎤 stopRecording error:', err);
            return { success: false };
        }
    },

    async cancelRecording(): Promise<RecordingResult> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            console.log('🎤 cancelRecording failed - module not available');
            return { success: false };
        }
        try {
            console.log('🎤 Cancelling native background recording...');
            const result = await NativeRecorder.cancelRecording();
            console.log('🎤 cancelRecording result:', result);
            return result;
        } catch (err) {
            console.error('🎤 cancelRecording error:', err);
            return { success: false };
        }
    },

    async isRecording(): Promise<boolean> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            return false;
        }
        try {
            const result = await NativeRecorder.isRecording();
            return result;
        } catch (err) {
            console.error('🎤 isRecording error:', err);
            return false;
        }
    },

    async getAudioLevel(): Promise<number> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            return 0;
        }
        try {
            const level = await NativeRecorder.getAudioLevel();
            return level;
        } catch (err) {
            return 0;
        }
    },

    async getSessionState(): Promise<SessionState | null> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            return null;
        }
        try {
            const state = await NativeRecorder.getSessionState();
            console.log('🎤 Session state:', state);
            return state;
        } catch (err) {
            console.error('🎤 getSessionState error:', err);
            return null;
        }
    },

    async isSessionActive(): Promise<boolean> {
        const state = await this.getSessionState();
        return state?.isSessionActive ?? false;
    },

    async cleanupSession(): Promise<RecordingResult> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            console.log('🎤 cleanupSession failed - module not available');
            return { success: false };
        }
        try {
            console.log('🎤 Cleaning up audio session...');
            const result = await NativeRecorder.cleanupSession();
            console.log('🎤 cleanupSession result:', result);
            return result;
        } catch (err) {
            console.error('🎤 cleanupSession error:', err);
            return { success: false };
        }
    },

    /**
     * Enable/disable the keep-alive watchdog.
     * When enabled, a native timer checks every 10 seconds if recording is still active.
     * If not, it restarts recording automatically. This keeps the mic alive in background.
     */
    async setKeepAliveEnabled(enabled: boolean): Promise<{ success: boolean; keepAliveEnabled: boolean }> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            console.log('🎤 setKeepAliveEnabled failed - module not available');
            return { success: false, keepAliveEnabled: false };
        }
        try {
            console.log(`🎤 Setting keep-alive enabled: ${enabled}`);
            const result = await NativeRecorder.setKeepAliveEnabled(enabled);
            console.log('🎤 setKeepAliveEnabled result:', result);
            return result;
        } catch (err) {
            console.error('🎤 setKeepAliveEnabled error:', err);
            return { success: false, keepAliveEnabled: false };
        }
    },

    /**
     * ATOMIC segment rotation - finishes current recording and immediately starts a new one.
     * This is the KEY method for background survival - there is ZERO gap where recorder is nil.
     * Returns the path to the OLD file (for transcription) while new recording continues.
     */
    async finishSegmentAndContinue(): Promise<RecordingResult & { newPath?: string }> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            console.log('🎤 finishSegmentAndContinue failed - module not available');
            return { success: false };
        }
        try {
            console.log('🎤 Finishing segment and continuing (atomic)...');
            const result = await NativeRecorder.finishSegmentAndContinue();
            console.log('🎤 finishSegmentAndContinue result:', result);
            return result;
        } catch (err) {
            console.error('🎤 finishSegmentAndContinue error:', err);
            return { success: false };
        }
    },

    /**
     * Write transcription result back to native (for Darwin notification-driven flow).
     * This completes the pending action and signals the keyboard via Darwin notification.
     */
    async writeTranscriptionResult(text: string, actionId: string): Promise<{ success: boolean }> {
        if (Platform.OS !== 'ios' || !NativeRecorder) {
            console.log('🎤 writeTranscriptionResult failed - module not available');
            return { success: false };
        }
        try {
            console.log(`🎤 Writing transcription result for action ${actionId}...`);
            const result = await NativeRecorder.writeTranscriptionResult(text, actionId);
            console.log('🎤 writeTranscriptionResult result:', result);
            return result;
        } catch (err) {
            console.error('🎤 writeTranscriptionResult error:', err);
            return { success: false };
        }
    },

    /**
     * Subscribe to transcription requests from native.
     * Native emits this event when keyboard requests transcription (instead of JS polling).
     * Handler receives { actionId, path } and should transcribe, then call writeTranscriptionResult.
     */
    onTranscribeRequested(handler: (request: TranscribeRequest) => void): EmitterSubscription | null {
        if (!eventEmitter) {
            console.log('🎤 onTranscribeRequested failed - event emitter not available');
            return null;
        }
        console.log('🎤 Subscribing to onTranscribeRequested events');
        return eventEmitter.addListener('onTranscribeRequested', handler);
    },
};
