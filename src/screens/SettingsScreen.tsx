import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Alert,
    Linking,
    Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { LANGUAGES, Language } from '../types';
import { SharedDefaults } from '../utils/SharedDefaults';

export default function SettingsScreen() {
    const { settings, updateSettings } = useApp();
    const [totalWords, setTotalWords] = useState(0);
    const [avgWpm, setAvgWpm] = useState(0);
    const [firstUseDate, setFirstUseDate] = useState<string>('');

    // Settings state
    const [interactionSounds, setInteractionSounds] = useState(true);
    const [keyboardFeedback, setKeyboardFeedback] = useState(true);
    const [smartFormatting, setSmartFormatting] = useState(true);
    const [baseCleanup, setBaseCleanup] = useState(true);
    const [formatLists, setFormatLists] = useState(true);
    const [privacyMode, setPrivacyMode] = useState(false);
    const [useBuiltInMic, setUseBuiltInMic] = useState(true);
    const [autoDisableMinutes, setAutoDisableMinutes] = useState(5); // default 5 min

    useEffect(() => {
        loadStats();
        loadSettings();
    }, []);

    const loadStats = async () => {
        try {
            const words = await SharedDefaults.getValue('aivoTotalWords') || 0;
            const wpm = await SharedDefaults.getValue('aivoAverageWpm') || 0;
            const firstUse = await SharedDefaults.getValue('aivoFirstUseDate');

            setTotalWords(words);
            setAvgWpm(wpm);

            if (firstUse) {
                const date = new Date(firstUse);
                setFirstUseDate(date.toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                }));
            }
        } catch (err) {
            console.error('Failed to load stats:', err);
        }
    };

    const loadSettings = async () => {
        try {
            const sounds = await SharedDefaults.getValue('aivoInteractionSounds');
            const feedback = await SharedDefaults.getValue('aivoKeyboardFeedback');
            const formatting = await SharedDefaults.getValue('aivoSmartFormatting');
            const cleanup = await SharedDefaults.getValue('aivoBaseCleanup');
            const lists = await SharedDefaults.getValue('aivoFormatLists');
            const privacy = await SharedDefaults.getValue('aivoPrivacyMode');
            const builtInMic = await SharedDefaults.getValue('aivoUseBuiltInMic');
            const autoDisable = await SharedDefaults.getValue('aivoAutoDisableMinutes');

            if (sounds !== null) setInteractionSounds(sounds);
            if (feedback !== null) setKeyboardFeedback(feedback);
            if (formatting !== null) setSmartFormatting(formatting);
            if (cleanup !== null) setBaseCleanup(cleanup);
            if (lists !== null) setFormatLists(lists !== 'false' && lists !== false);
            if (privacy !== null) setPrivacyMode(privacy);
            if (builtInMic !== null) setUseBuiltInMic(builtInMic);
            if (autoDisable !== null && autoDisable !== undefined) setAutoDisableMinutes(autoDisable);
        } catch (err) {
            console.error('Failed to load settings:', err);
        }
    };

    const saveSetting = async (key: string, value: any) => {
        await SharedDefaults.setValue(key, value);
    };

    const setSecondaryLanguage = (lang: Language) => {
        if (lang === settings.primaryLanguage) return; // Can't be same as primary

        const currentSecondary = settings.selectedLanguages.find(l => l !== settings.primaryLanguage);
        if (currentSecondary === lang) {
            // Tapping current secondary deselects it — primary only
            const newLanguages = [settings.primaryLanguage];
            updateSettings({ selectedLanguages: newLanguages });
            saveSetting('aivoSelectedLanguages', JSON.stringify(newLanguages));
            saveSetting('aivoSecondaryLanguage', '');
        } else {
            // Set as new secondary (replaces any existing secondary)
            const newLanguages = [settings.primaryLanguage, lang];
            updateSettings({ selectedLanguages: newLanguages });
            saveSetting('aivoSelectedLanguages', JSON.stringify(newLanguages));
            saveSetting('aivoSecondaryLanguage', lang);
        }
    };

    const setPrimaryLanguage = (lang: Language) => {
        const currentSecondary = settings.selectedLanguages.find(l => l !== settings.primaryLanguage);
        // Keep secondary if it exists and isn't the new primary
        const newLanguages = currentSecondary && currentSecondary !== lang
            ? [lang, currentSecondary]
            : [lang];
        updateSettings({
            primaryLanguage: lang,
            selectedLanguages: newLanguages,
        });
        saveSetting('aivoPrimaryLanguage', lang);
        saveSetting('aivoSelectedLanguages', JSON.stringify(newLanguages));
    };

    const clearHistory = async () => {
        Alert.alert(
            'Clear History',
            'Are you sure you want to clear all transcription history?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: async () => {
                        await SharedDefaults.setValue('aivoTranscriptionHistory', JSON.stringify([]));
                        Alert.alert('Cleared', 'Transcription history has been cleared.');
                    },
                },
            ]
        );
    };

    const resetStats = async () => {
        Alert.alert(
            'Reset Statistics',
            'Are you sure you want to reset all statistics?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reset',
                    style: 'destructive',
                    onPress: async () => {
                        await SharedDefaults.setValue('aivoTotalWords', 0);
                        await SharedDefaults.setValue('aivoTotalSessions', 0);
                        await SharedDefaults.setValue('aivoAverageWpm', 0);
                        setTotalWords(0);
                        setAvgWpm(0);
                        Alert.alert('Reset', 'Statistics have been reset.');
                    },
                },
            ]
        );
    };

    const openKeyboard = () => {
        Linking.openURL('app-settings:');
    };

    const handleAutoDisableChange = () => {
        Alert.alert(
            'Auto-disable Flow',
            'Automatically disable recording after a period of inactivity',
            [
                { text: 'Never', onPress: () => { setAutoDisableMinutes(0); saveSetting('aivoAutoDisableMinutes', 0); } },
                { text: '5 minutes', onPress: () => { setAutoDisableMinutes(5); saveSetting('aivoAutoDisableMinutes', 5); } },
                { text: '15 minutes', onPress: () => { setAutoDisableMinutes(15); saveSetting('aivoAutoDisableMinutes', 15); } },
                { text: '30 minutes', onPress: () => { setAutoDisableMinutes(30); saveSetting('aivoAutoDisableMinutes', 30); } },
                { text: 'Cancel', style: 'cancel' },
            ]
        );
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                <View style={styles.header}>
                    <Text style={styles.title}>Settings</Text>
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.contentContainer}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Account Stats Card */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Your Stats</Text>
                        <View style={styles.statsGrid}>
                            <View style={styles.statBox}>
                                <Text style={styles.statValue}>{totalWords.toLocaleString()}</Text>
                                <Text style={styles.statLabel}>Total Words</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={styles.statValue}>{avgWpm}</Text>
                                <Text style={styles.statLabel}>Avg WPM</Text>
                            </View>
                        </View>
                        {firstUseDate && (
                            <Text style={styles.memberSince}>Member since {firstUseDate}</Text>
                        )}
                    </View>

                    {/* General Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>General</Text>

                        {/* Keyboard Settings */}
                        <Pressable style={styles.actionButton} onPress={openKeyboard}>
                            <View style={styles.actionIcon}>
                                <Feather name="type" size={20} color="#555" />
                            </View>
                            <View style={styles.actionInfo}>
                                <Text style={styles.actionTitle}>Keyboard Settings</Text>
                                <Text style={styles.actionSubtitle}>Configure Aivo keyboard in iOS</Text>
                            </View>
                            <Text style={styles.actionArrow}>›</Text>
                        </Pressable>

                        {/* Auto-disable Flow */}
                        <Pressable style={[styles.settingRow, { marginTop: 12 }]} onPress={handleAutoDisableChange}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingTitle}>Disable Flow after</Text>
                                <Text style={styles.settingSubtitle}>Auto turn off recording</Text>
                            </View>
                            <Text style={styles.settingValue}>
                                {autoDisableMinutes === 0 ? 'Never' : `${autoDisableMinutes} min`}
                            </Text>
                        </Pressable>

                        {/* Keyboard Feedback */}
                        <View style={[styles.settingRow, { marginTop: 12 }]}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingTitle}>Keyboard feedback</Text>
                                <Text style={styles.settingSubtitle}>Haptic feedback when typing</Text>
                            </View>
                            <Switch
                                value={keyboardFeedback}
                                onValueChange={(value) => {
                                    setKeyboardFeedback(value);
                                    saveSetting('aivoKeyboardFeedback', value);
                                }}
                                trackColor={{ false: '#E0E0E0', true: '#9966FF' }}
                                thumbColor="#FFFFFF"
                            />
                        </View>
                    </View>

                    {/* Audio Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Audio</Text>

                        {/* Interaction Sounds */}
                        <View style={styles.settingRow}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingTitle}>Interaction sounds</Text>
                                <Text style={styles.settingSubtitle}>Play sounds for actions</Text>
                            </View>
                            <Switch
                                value={interactionSounds}
                                onValueChange={(value) => {
                                    setInteractionSounds(value);
                                    saveSetting('aivoInteractionSounds', value);
                                }}
                                trackColor={{ false: '#E0E0E0', true: '#9966FF' }}
                                thumbColor="#FFFFFF"
                            />
                        </View>

                        {/* Built-in Mic */}
                        <View style={[styles.settingRow, { marginTop: 12 }]}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingTitle}>Use built-in microphone</Text>
                                <Text style={styles.settingSubtitle}>Prefer iPhone mic over headphones</Text>
                            </View>
                            <Switch
                                value={useBuiltInMic}
                                onValueChange={(value) => {
                                    setUseBuiltInMic(value);
                                    saveSetting('aivoUseBuiltInMic', value);
                                }}
                                trackColor={{ false: '#E0E0E0', true: '#9966FF' }}
                                thumbColor="#FFFFFF"
                            />
                        </View>
                    </View>

                    {/* Personalization Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Personalization</Text>

                        {/* Base Cleanup */}
                        <View style={styles.settingRow}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingTitle}>Remove filler words</Text>
                                <Text style={styles.settingSubtitle}>Clean up öh, liksom, typ, um, like</Text>
                            </View>
                            <Switch
                                value={baseCleanup}
                                onValueChange={(value) => {
                                    setBaseCleanup(value);
                                    saveSetting('aivoBaseCleanup', value);
                                }}
                                trackColor={{ false: '#E0E0E0', true: '#9966FF' }}
                                thumbColor="#FFFFFF"
                            />
                        </View>

                        {/* Smart Formatting */}
                        <View style={[styles.settingRow, { marginTop: 12 }]}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingTitle}>Smart formatting</Text>
                                <Text style={styles.settingSubtitle}>Apply mode-specific processing</Text>
                            </View>
                            <Switch
                                value={smartFormatting}
                                onValueChange={(value) => {
                                    setSmartFormatting(value);
                                    saveSetting('aivoSmartFormatting', value);
                                }}
                                trackColor={{ false: '#E0E0E0', true: '#9966FF' }}
                                thumbColor="#FFFFFF"
                            />
                        </View>

                        {/* Format Lists */}
                        <View style={[styles.settingRow, { marginTop: 12 }]}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingTitle}>Format lists</Text>
                                <Text style={styles.settingSubtitle}>Convert "one, two, three" to numbered lists</Text>
                            </View>
                            <Switch
                                value={formatLists}
                                onValueChange={(value) => {
                                    setFormatLists(value);
                                    saveSetting('aivoFormatLists', value);
                                }}
                                trackColor={{ false: '#E0E0E0', true: '#9966FF' }}
                                thumbColor="#FFFFFF"
                            />
                        </View>
                    </View>

                    {/* Languages Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Languages</Text>
                        <Text style={styles.sectionDescription}>
                            Tap to set as primary. Tap a second language to add it as secondary.
                        </Text>
                        <View style={styles.languageList}>
                            {Object.values(LANGUAGES).map((lang) => {
                                const isPrimary = settings.primaryLanguage === lang.code;
                                const isSecondary = !isPrimary && settings.selectedLanguages.includes(lang.code);
                                return (
                                    <Pressable
                                        key={lang.code}
                                        style={[
                                            styles.languageButton,
                                            (isPrimary || isSecondary) && styles.languageButtonActive,
                                            isPrimary && styles.languageButtonPrimary,
                                        ]}
                                        onPress={() => isPrimary ? null : isSecondary ? setSecondaryLanguage(lang.code) : setSecondaryLanguage(lang.code)}
                                        onLongPress={() => setPrimaryLanguage(lang.code)}
                                    >
                                        <Text style={styles.languageFlag}>{lang.flag}</Text>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.languageName}>{lang.nativeName}</Text>
                                            {isPrimary && (
                                                <Text style={styles.primaryLabel}>Primary</Text>
                                            )}
                                            {isSecondary && (
                                                <Text style={styles.secondaryLabel}>Secondary</Text>
                                            )}
                                        </View>
                                        {(isPrimary || isSecondary) && (
                                            <View style={[styles.checkmark, isSecondary && styles.checkmarkSecondary]}>
                                                <Feather name={isPrimary ? 'star' : 'check'} size={14} color="#FFFFFF" />
                                            </View>
                                        )}
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>

                    {/* Data and Privacy Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Data and Privacy</Text>

                        {/* Privacy Mode */}
                        <View style={styles.settingRow}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingTitle}>Privacy mode</Text>
                                <Text style={styles.settingSubtitle}>Don't save transcription history</Text>
                            </View>
                            <Switch
                                value={privacyMode}
                                onValueChange={(value) => {
                                    setPrivacyMode(value);
                                    saveSetting('aivoPrivacyMode', value);
                                }}
                                trackColor={{ false: '#E0E0E0', true: '#9966FF' }}
                                thumbColor="#FFFFFF"
                            />
                        </View>

                        {/* Clear History */}
                        <Pressable style={[styles.dangerButton, { marginTop: 16 }]} onPress={clearHistory}>
                            <Text style={styles.dangerButtonText}>Clear Transcription History</Text>
                        </Pressable>

                        {/* Reset Stats */}
                        <Pressable style={[styles.dangerButton, { marginTop: 12 }]} onPress={resetStats}>
                            <Text style={styles.dangerButtonText}>Reset Statistics</Text>
                        </Pressable>
                    </View>

                    {/* About */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>About</Text>
                        <View style={styles.aboutCard}>
                            <Text style={styles.aboutTitle}>Aivo</Text>
                            <Text style={styles.aboutVersion}>Version 1.0.0</Text>
                            <Text style={styles.aboutText}>
                                Voice-to-text anywhere on your device
                            </Text>
                        </View>
                    </View>
                </ScrollView>

            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FAF8F5',
    },
    safeArea: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    title: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        padding: 16,
        paddingBottom: 100,
    },
    card: {
        backgroundColor: '#9966FF',
        borderRadius: 16,
        padding: 20,
        marginBottom: 24,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.8)',
        marginBottom: 16,
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 16,
    },
    statBox: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 28,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    statLabel: {
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 4,
    },
    memberSince: {
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.6)',
        textAlign: 'center',
        marginTop: 16,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 12,
    },
    sectionDescription: {
        fontSize: 14,
        color: '#666666',
        lineHeight: 20,
        marginBottom: 12,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
    },
    actionIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#F0EBE3',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    actionIconText: {
        fontSize: 20,
    },
    actionInfo: {
        flex: 1,
    },
    actionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1A1A1A',
    },
    actionSubtitle: {
        fontSize: 13,
        color: '#666666',
        marginTop: 2,
    },
    actionArrow: {
        fontSize: 24,
        color: '#999999',
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
    },
    settingInfo: {
        flex: 1,
    },
    settingTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1A1A1A',
    },
    settingSubtitle: {
        fontSize: 13,
        color: '#666666',
        marginTop: 2,
    },
    settingValue: {
        fontSize: 16,
        color: '#9966FF',
        fontWeight: '600',
    },
    languageList: {
        gap: 12,
    },
    languageButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    languageButtonActive: {
        borderColor: '#9966FF',
        backgroundColor: '#F5F0FF',
    },
    languageButtonPrimary: {
        borderWidth: 3,
    },
    languageFlag: {
        fontSize: 24,
        marginRight: 12,
    },
    languageName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1A1A1A',
    },
    primaryLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: '#9966FF',
        marginTop: 2,
    },
    secondaryLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: '#666666',
        marginTop: 2,
    },
    checkmark: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#9966FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkmarkSecondary: {
        backgroundColor: '#CCBBFF',
    },
    checkmarkText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },
    dangerButton: {
        backgroundColor: '#FFE5E5',
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 20,
        alignItems: 'center',
    },
    dangerButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#FF4444',
    },
    aboutCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
    },
    aboutTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    aboutVersion: {
        fontSize: 14,
        color: '#999999',
        marginTop: 4,
    },
    aboutText: {
        fontSize: 14,
        color: '#666666',
        marginTop: 12,
        textAlign: 'center',
    },
});
