import { NativeModules, Platform } from 'react-native';

const { AppMinimize: NativeAppMinimize } = NativeModules;

// Log whether the module is available on startup
console.log('📱 AppMinimize available:', !!NativeAppMinimize);
if (!NativeAppMinimize && Platform.OS === 'ios') {
    console.warn('⚠️ AppMinimize not found - native module may not be added to Xcode project');
}

export interface MinimizeResult {
    success: boolean;
    method?: string;
    reason?: string;
}

export const AppMinimize = {
    isAvailable(): boolean {
        return Platform.OS === 'ios' && !!NativeAppMinimize;
    },

    async minimize(): Promise<MinimizeResult> {
        if (Platform.OS !== 'ios' || !NativeAppMinimize) {
            console.log('📱 minimize failed - module not available');
            return { success: false, reason: 'Module not available' };
        }
        try {
            console.log('📱 Calling native minimize...');
            const result = await NativeAppMinimize.minimize();
            console.log('📱 minimize result:', result);
            return result;
        } catch (err) {
            console.error('📱 minimize error:', err);
            return { success: false, reason: String(err) };
        }
    },

    async openURL(url: string): Promise<MinimizeResult> {
        if (Platform.OS !== 'ios' || !NativeAppMinimize) {
            console.log('📱 openURL failed - module not available');
            return { success: false, reason: 'Module not available' };
        }
        try {
            console.log('📱 Opening URL:', url);
            const result = await NativeAppMinimize.openURL(url);
            console.log('📱 openURL result:', result);
            return result;
        } catch (err) {
            console.error('📱 openURL error:', err);
            return { success: false, reason: String(err) };
        }
    },
};
