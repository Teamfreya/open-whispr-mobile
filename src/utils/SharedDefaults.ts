import { NativeModules, Platform } from 'react-native';

const { SharedDefaultsModule } = NativeModules;

// Log whether the module is available on startup
console.log('📦 SharedDefaultsModule available:', !!SharedDefaultsModule);
if (!SharedDefaultsModule && Platform.OS === 'ios') {
    console.warn('⚠️ SharedDefaultsModule not found - native module may not be added to Xcode project');
}

export const SharedDefaults = {
    isAvailable(): boolean {
        return Platform.OS === 'ios' && !!SharedDefaultsModule;
    },

    async getValue(key: string): Promise<any> {
        if (Platform.OS !== 'ios' || !SharedDefaultsModule) {
            console.log('📦 getValue failed - module not available');
            return null;
        }
        try {
            const value = await SharedDefaultsModule.getValue(key);
            console.log(`📦 getValue(${key}):`, value);
            return value;
        } catch (err) {
            console.error('📦 getValue error:', err);
            return null;
        }
    },

    async setValue(key: string, value: any): Promise<boolean> {
        if (Platform.OS !== 'ios' || !SharedDefaultsModule) {
            return false;
        }
        try {
            return await SharedDefaultsModule.setValue(key, value);
        } catch (err) {
            console.error('📦 setValue error:', err);
            return false;
        }
    },

    async removeValue(key: string): Promise<boolean> {
        if (Platform.OS !== 'ios' || !SharedDefaultsModule) {
            return false;
        }
        try {
            return await SharedDefaultsModule.removeValue(key);
        } catch (err) {
            console.error('📦 removeValue error:', err);
            return false;
        }
    },
};
