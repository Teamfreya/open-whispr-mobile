import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, Transcription, Language } from '../types';
import { checkSubscriptionStatus, initializePurchases, SubscriptionStatus } from '../utils/subscription';
import { getQuotaInfo, syncProStatus, QuotaInfo } from '../utils/quotaTracker';
import { getStoredUser } from '../utils/api';
import { SharedDefaults } from '../utils/SharedDefaults';

interface AppContextType {
    settings: AppSettings;
    updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
    transcriptions: Transcription[];
    addTranscription: (transcription: Transcription) => Promise<void>;
    clearHistory: () => Promise<void>;
    isLoading: boolean;
    subscription: SubscriptionStatus;
    refreshSubscription: () => Promise<void>;
    setSubscriptionStatus: (status: SubscriptionStatus) => Promise<void>;
    weeklyQuota: QuotaInfo;
    refreshQuota: () => Promise<void>;
}

const defaultSettings: AppSettings = {
    openaiApiKey: '',
    selectedLanguages: ['en'],
    primaryLanguage: 'en',
    autoCopy: true,
    hapticFeedback: true,
    hasCompletedOnboarding: false,
    plan: 'basic',
};

const defaultSubscription: SubscriptionStatus = {
    isPro: false,
    isTrialActive: false,
    willRenew: false,
};

const defaultQuota: QuotaInfo = {
    used: 0,
    limit: 1000,
    remaining: 1000,
    resetDate: new Date(),
    isPro: false,
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [settings, setSettings] = useState<AppSettings>(defaultSettings);
    const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [subscription, setSubscription] = useState<SubscriptionStatus>(defaultSubscription);
    const [weeklyQuota, setWeeklyQuota] = useState<QuotaInfo>(defaultQuota);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [savedSettings, savedTranscriptions] = await Promise.all([
                AsyncStorage.getItem('settings'),
                AsyncStorage.getItem('transcriptions'),
            ]);

            let parsedSettings = savedSettings ? JSON.parse(savedSettings) : null;

            // IMPORTANT: Check SharedDefaults as a backup for hasCompletedOnboarding
            // This protects against iOS clearing AsyncStorage during memory pressure
            // (which can happen when background audio recording uses a lot of memory)
            const onboardingCompletedBackup = await SharedDefaults.getValue('aivoOnboardingCompleted');
            console.log('🔐 Onboarding backup check - AsyncStorage:', parsedSettings?.hasCompletedOnboarding, 'SharedDefaults:', onboardingCompletedBackup);

            if (parsedSettings) {
                // If SharedDefaults says onboarding is complete but AsyncStorage doesn't,
                // trust SharedDefaults (it survives iOS memory pressure better)
                if (!parsedSettings.hasCompletedOnboarding && onboardingCompletedBackup === true) {
                    console.log('🔐 Restoring onboarding status from SharedDefaults backup');
                    parsedSettings.hasCompletedOnboarding = true;
                    // Re-save to AsyncStorage to repair it
                    await AsyncStorage.setItem('settings', JSON.stringify(parsedSettings));
                }
                setSettings(parsedSettings);
            } else if (onboardingCompletedBackup === true) {
                // AsyncStorage is completely empty but SharedDefaults has the backup
                console.log('🔐 AsyncStorage empty - restoring from SharedDefaults backup');
                const restoredSettings = { ...defaultSettings, hasCompletedOnboarding: true };
                setSettings(restoredSettings);
                await AsyncStorage.setItem('settings', JSON.stringify(restoredSettings));
            }

            if (savedTranscriptions) {
                setTranscriptions(JSON.parse(savedTranscriptions));
            }

            // Initialize RevenueCat and check subscription
            await initializePurchases();
            await refreshSubscription();
            await refreshQuota();
        } catch (error) {
            console.error('Error loading data:', error);

            // Even if there's an error, try to recover from SharedDefaults
            try {
                const onboardingCompletedBackup = await SharedDefaults.getValue('aivoOnboardingCompleted');
                if (onboardingCompletedBackup === true) {
                    console.log('🔐 Error recovery - restoring onboarding from SharedDefaults');
                    setSettings(prev => ({ ...prev, hasCompletedOnboarding: true }));
                }
            } catch (e) {
                // Ignore backup recovery errors
            }
        } finally {
            setIsLoading(false);
        }
    };

    const refreshSubscription = async () => {
        try {
            const status = await checkSubscriptionStatus();
            await applySubscriptionStatus(status);
        } catch (err) {
            console.error('Failed to refresh subscription:', err);
        }
    };

    // Set subscription status directly (use after purchase to avoid re-querying)
    const setSubscriptionStatus = async (status: SubscriptionStatus) => {
        await applySubscriptionStatus(status);
    };

    // Internal helper to apply subscription status
    const applySubscriptionStatus = async (status: SubscriptionStatus) => {
        setSubscription(status);

        // Check if user has a forever-free promo code
        const user = await getStoredUser();
        const hasPromo = !!user?.promoCode;
        const isPro = status.isPro || hasPromo;

        // Sync Pro status to SharedDefaults so keyboard extension can read it
        await syncProStatus(isPro);

        // Update local settings cache
        const plan: 'pro' | 'basic' = isPro ? 'pro' : 'basic';
        setSettings(prev => {
            if (prev.plan !== plan) {
                const updated = { ...prev, plan };
                AsyncStorage.setItem('settings', JSON.stringify(updated));
                return updated;
            }
            return prev;
        });
    };

    const refreshQuota = async () => {
        try {
            const quota = await getQuotaInfo();
            setWeeklyQuota(quota);
        } catch (err) {
            console.error('Failed to refresh quota:', err);
        }
    };

    const updateSettings = async (newSettings: Partial<AppSettings>) => {
        const updated = { ...settings, ...newSettings };
        setSettings(updated);
        await AsyncStorage.setItem('settings', JSON.stringify(updated));

        // Backup critical settings to SharedDefaults (survives iOS memory pressure)
        if (newSettings.hasCompletedOnboarding === true) {
            console.log('🔐 Backing up onboarding status to SharedDefaults');
            await SharedDefaults.setValue('aivoOnboardingCompleted', true);
        }
    };

    const addTranscription = async (transcription: Transcription) => {
        const updated = [transcription, ...transcriptions].slice(0, 100);
        setTranscriptions(updated);
        await AsyncStorage.setItem('transcriptions', JSON.stringify(updated));
    };

    const clearHistory = async () => {
        setTranscriptions([]);
        await AsyncStorage.removeItem('transcriptions');
    };

    return (
        <AppContext.Provider
            value={{
                settings,
                updateSettings,
                transcriptions,
                addTranscription,
                clearHistory,
                isLoading,
                subscription,
                refreshSubscription,
                setSubscriptionStatus,
                weeklyQuota,
                refreshQuota,
            }}
        >
            {children}
        </AppContext.Provider>
    );
};

export const useApp = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within AppProvider');
    }
    return context;
};
