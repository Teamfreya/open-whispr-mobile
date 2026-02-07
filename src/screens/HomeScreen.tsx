import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Switch,
    Linking,
} from 'react-native';
import { Audio } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { BackgroundAudioRecorder } from '../utils/BackgroundAudioRecorder';
import { SharedDefaults } from '../utils/SharedDefaults';
import { LiveActivity } from '../utils/liveActivity';
import { getStoredUser, AivoUser } from '../utils/api';
import SidePanel from '../components/SidePanel';

interface TranscriptionEntry {
    id: string;
    text: string;
    timestamp: number;
    wordCount: number;
}

interface TranscriptionSection {
    title: string;
    data: TranscriptionEntry[];
}

export default function HomeScreen() {
    const { settings, subscription, weeklyQuota, refreshSubscription, refreshQuota } = useApp();
    const navigation = useNavigation<any>();
    const [showSidePanel, setShowSidePanel] = useState(false);
    const [isMicEnabled, setIsMicEnabled] = useState(false);
    const [selectedModeName, setSelectedModeName] = useState('Accurate');
    const [totalWords, setTotalWords] = useState(0);
    const [totalTranscriptions, setTotalTranscriptions] = useState(0);
    const [transcriptionHistory, setTranscriptionHistory] = useState<TranscriptionSection[]>([]);
    const [user, setUser] = useState<AivoUser | null>(null);

    // Track last known session state to detect transitions (ChatGPT fix: prevent LiveActivity spam)
    const lastSessionActiveRef = useRef<boolean | null>(null);

    // Refresh user data, quota, and mic state when screen is focused
    // This ensures UI updates after returning from Plans, Account, or after session changes
    useFocusEffect(
        useCallback(() => {
            getStoredUser().then(setUser);
            // Only refresh quota, not subscription
            // Subscription is already set correctly after purchase via setSubscriptionStatus
            // Calling refreshSubscription here could overwrite the correct status
            // if RevenueCat hasn't synced yet (especially in StoreKit testing)
            refreshQuota();

            // Sync mic toggle with actual session state
            // This catches cases where the session ended (cancel, timeout, etc.)
            // but the toggle wasn't updated
            SharedDefaults.getValue('aivoSessionActive').then(async (sessionActive: any) => {
                const isActive = sessionActive === true;
                setIsMicEnabled(isActive);

                // ChatGPT fix: Only end Live Activity on TRANSITION from true to false
                // This prevents spamming endActivity every focus when session is already inactive
                const wasActive = lastSessionActiveRef.current;
                lastSessionActiveRef.current = isActive;

                if (wasActive === true && !isActive) {
                    console.log('🎬 Session transitioned to inactive - ending Live Activity');
                    await LiveActivity.end();
                }
            });
        }, [refreshQuota])
    );

    // Check mic enabled state and load stats on mount
    useEffect(() => {
        const loadData = async () => {
            // Check mic enabled flag - default to OFF (false) if not set
            const micEnabled = await SharedDefaults.getValue('aivoMicEnabled');
            setIsMicEnabled(micEnabled === true);

            // Load stats
            const words = await SharedDefaults.getValue('aivoTotalWords') || 0;
            const sessions = await SharedDefaults.getValue('aivoTotalSessions') || 0;
            setTotalWords(words);
            setTotalTranscriptions(sessions);

            // Load transcription history
            await loadTranscriptionHistory();

            // Load selected mode name
            await loadSelectedMode();
        };

        loadData();
        const interval = setInterval(loadData, 2000);
        return () => clearInterval(interval);
    }, []);

    const loadSelectedMode = async () => {
        try {
            const modeId = await SharedDefaults.getValue('aivoSelectedMode') || 'accurate';
            const modeNames: { [key: string]: string } = {
                'accurate': 'Accurate',
                'fix-grammar': 'Fix Grammar',
                'professional': 'Professional',
                'casual': 'Casual',
                'summarize': 'Summarize',
                'bullet-points': 'Bullet Points',
            };

            if (modeNames[modeId]) {
                setSelectedModeName(modeNames[modeId]);
            } else {
                // Custom mode - try to find its name
                const customModesJson = await SharedDefaults.getValue('aivoCustomModes');
                if (customModesJson) {
                    const customModes = JSON.parse(customModesJson);
                    const mode = customModes.find((m: any) => m.id === modeId);
                    if (mode) {
                        setSelectedModeName(mode.name);
                    }
                }
            }
        } catch (err) {
            console.error('Failed to load mode:', err);
        }
    };

    const loadTranscriptionHistory = async () => {
        try {
            const historyJson = await SharedDefaults.getValue('aivoTranscriptionHistory');
            const history: TranscriptionEntry[] = historyJson ? JSON.parse(historyJson) : [];

            // Group by day
            const grouped = groupByDay(history);
            setTranscriptionHistory(grouped);
        } catch (err) {
            console.error('Failed to load history:', err);
        }
    };

    const groupByDay = (entries: TranscriptionEntry[]): TranscriptionSection[] => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const yesterday = today - 86400000;

        const groups: { [key: string]: TranscriptionEntry[] } = {};

        // Sort by timestamp descending (newest first)
        const sorted = [...entries].sort((a, b) => b.timestamp - a.timestamp);

        sorted.forEach(entry => {
            const entryDate = new Date(entry.timestamp);
            const entryDay = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate()).getTime();

            let key: string;
            if (entryDay === today) {
                key = 'Today';
            } else if (entryDay === yesterday) {
                key = 'Yesterday';
            } else {
                key = entryDate.toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                });
            }

            if (!groups[key]) {
                groups[key] = [];
            }
            groups[key].push(entry);
        });

        // Convert to sections array, maintaining order
        const sections: TranscriptionSection[] = [];
        const orderedKeys = Object.keys(groups);

        // Put Today first, then Yesterday, then dates in reverse chronological order
        if (groups['Today']) {
            sections.push({ title: 'Today', data: groups['Today'] });
            delete groups['Today'];
        }
        if (groups['Yesterday']) {
            sections.push({ title: 'Yesterday', data: groups['Yesterday'] });
            delete groups['Yesterday'];
        }

        // Add remaining dates
        Object.keys(groups).forEach(key => {
            sections.push({ title: key, data: groups[key] });
        });

        return sections;
    };

    const formatTime = (timestamp: number): string => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    };

    const handleMicToggle = async (value: boolean) => {
        if (!value) {
            // Toggle OFF - notify App.tsx to stop polling and clean up module-level state
            // This triggers cancelRecording() in App.tsx which handles full cleanup
            console.log('🔇 User toggled mic OFF');
            setIsMicEnabled(false);
            await Linking.openURL('aivo://cancel');
        } else {
            // Toggle ON - start recording session
            console.log('🎤 User toggled mic ON - starting recording session');

            // Request mic permission first
            const { status: permissionStatus } = await Audio.requestPermissionsAsync();
            if (permissionStatus !== 'granted') {
                console.log('🎤 Microphone permission not granted');
                return; // Don't toggle on if no permission
            }

            // Start the native background recording
            const result = await BackgroundAudioRecorder.startRecording();
            if (!result.success || !result.path) {
                console.error('🎤 Failed to start recording from toggle');
                return; // Don't toggle on if recording failed
            }

            console.log('🎤 Recording started from toggle at:', result.path);
            setIsMicEnabled(true);

            // Set all SharedDefaults flags so keyboard knows session is active
            await SharedDefaults.setValue('aivoMicEnabled', true);
            await SharedDefaults.setValue('aivoSessionActive', true);
            await SharedDefaults.setValue('aivoSessionTimestamp', Date.now());
            await SharedDefaults.setValue('aivoIsRecording', true);
            await SharedDefaults.setValue('aivoHasTranscribed', false);
            await SharedDefaults.removeValue('aivoAction');

            // Store recording path so App.tsx can pick it up
            await SharedDefaults.setValue('aivoRecordingPath', result.path);

            // Notify App.tsx to pick up the session and start action polling
            // This sets module-level state in App.tsx without showing RecordScreen
            Linking.openURL('aivo://session-started');

            // Start Live Activity
            LiveActivity.start(Date.now().toString());
        }
    };

    const renderTranscriptionItem = ({ item }: { item: TranscriptionEntry }) => (
        <View style={styles.historyItem}>
            <Text style={styles.historyText}>{item.text}</Text>
            <View style={styles.historyMeta}>
                <View style={styles.accurateBadge}>
                    <Text style={styles.accurateBadgeText}>Accurate</Text>
                </View>
                <Text style={styles.historyTime}>{formatTime(item.timestamp)}</Text>
            </View>
        </View>
    );

    const renderSectionHeader = ({ section }: { section: TranscriptionSection }) => (
        <Text style={styles.sectionHeader}>{section.title}</Text>
    );

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        <Text style={styles.logo}>Aivo</Text>
                    </View>
                    <Pressable
                        style={styles.menuButton}
                        onPress={() => setShowSidePanel(true)}
                        hitSlop={8}
                    >
                        <View style={styles.menuLine} />
                        <View style={styles.menuLine} />
                        <View style={styles.menuLine} />
                    </Pressable>
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.contentContainer}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Start Aivo Mode Card */}
                    <View style={[styles.card, styles.toggleCard]}>
                        <View style={styles.cardContent}>
                            <Text style={styles.cardTitle}>Start Aivo Mode</Text>
                            <Text style={styles.cardSubtitle}>Enable dictation from any app</Text>
                        </View>
                        <Switch
                            value={isMicEnabled}
                            onValueChange={handleMicToggle}
                            trackColor={{ false: '#E5E5E5', true: '#9966FF' }}
                            thumbColor="#FFFFFF"
                            ios_backgroundColor="#E5E5E5"
                        />
                    </View>

                    {/* Time Saved Card */}
                    <View style={styles.timeSavedCard}>
                        <View style={styles.timeSavedIcon}>
                            <Feather name="clock" size={24} color="#9966FF" />
                        </View>
                        <View style={styles.timeSavedContent}>
                            <Text style={styles.timeSavedValue}>
                                {Math.round(totalWords / 40)} min
                            </Text>
                            <Text style={styles.timeSavedLabel}>Time saved with Aivo</Text>
                            <Text style={styles.timeSavedSubtext}>
                                Based on {totalWords.toLocaleString()} words transcribed
                            </Text>
                        </View>
                        {!subscription.isPro && (
                            <Pressable
                                style={styles.timeSavedUpgrade}
                                onPress={() => navigation.navigate('Plans')}
                            >
                                <Text style={styles.timeSavedUpgradeText}>Save more</Text>
                                <Feather name="chevron-right" size={14} color="#9966FF" />
                            </Pressable>
                        )}
                    </View>

                    {/* Statistics Card */}
                    <View style={styles.card}>
                        <Text style={styles.statsTitle}>Statistics</Text>
                        <View style={styles.statsRow}>
                            <View style={styles.statItem}>
                                <View style={styles.statLabelRow}>
                                    <Feather name="file-text" size={14} color="#666666" style={{ marginRight: 6 }} />
                                    <Text style={styles.statLabel}>Total Words</Text>
                                </View>
                                <Text style={styles.statValue}>{totalWords.toLocaleString()}</Text>
                            </View>
                            <View style={styles.statItem}>
                                <View style={styles.statLabelRow}>
                                    <Feather name="list" size={14} color="#666666" style={{ marginRight: 6 }} />
                                    <Text style={styles.statLabel}>Transcripts</Text>
                                </View>
                                <Text style={styles.statValuePurple}>{totalTranscriptions}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Weekly Quota (Basic users only) */}
                    {!subscription.isPro && (
                        <View style={styles.card}>
                            <View style={styles.quotaHeader}>
                                <Text style={styles.quotaTitle}>Weekly Usage</Text>
                                <Text style={styles.quotaCount}>
                                    {weeklyQuota.used.toLocaleString()} / {weeklyQuota.limit.toLocaleString()}
                                </Text>
                            </View>
                            <View style={styles.quotaBarBg}>
                                <View
                                    style={[
                                        styles.quotaBarFill,
                                        {
                                            width: `${Math.min(100, (weeklyQuota.used / weeklyQuota.limit) * 100)}%`,
                                            backgroundColor: weeklyQuota.remaining <= 0 ? '#E53935' :
                                                (weeklyQuota.used / weeklyQuota.limit) >= 0.8 ? '#FF9800' : '#9966FF',
                                        },
                                    ]}
                                />
                            </View>
                            {weeklyQuota.remaining <= 0 ? (
                                <Pressable
                                    style={styles.upgradePromptUrgent}
                                    onPress={() => navigation.navigate('Plans')}
                                >
                                    <Feather name="alert-circle" size={16} color="#FFF" />
                                    <Text style={styles.upgradePromptUrgentText}>
                                        Limit reached! Upgrade now for unlimited words
                                    </Text>
                                    <Feather name="chevron-right" size={16} color="#FFF" />
                                </Pressable>
                            ) : (weeklyQuota.used / weeklyQuota.limit) >= 0.8 ? (
                                <Pressable
                                    style={styles.upgradePromptWarning}
                                    onPress={() => navigation.navigate('Plans')}
                                >
                                    <Feather name="zap" size={14} color="#FF9800" />
                                    <Text style={styles.upgradePromptWarningText}>
                                        {Math.round((1 - weeklyQuota.used / weeklyQuota.limit) * 100)}% remaining — Upgrade for unlimited
                                    </Text>
                                </Pressable>
                            ) : (
                                <Text style={styles.quotaReset}>
                                    Resets {weeklyQuota.resetDate.toLocaleDateString()}
                                </Text>
                            )}
                        </View>
                    )}

                    {/* Transcription History */}
                    {transcriptionHistory.length > 0 ? (
                        transcriptionHistory.map((section) => (
                            <View key={section.title}>
                                <Text style={styles.sectionHeader}>{section.title}</Text>
                                {section.data.map((item) => (
                                    <View key={item.id} style={styles.historyItem}>
                                        <Text style={styles.historyText}>{item.text}</Text>
                                        <View style={styles.historyMeta}>
                                            <View style={styles.accurateBadge}>
                                                <Text style={styles.accurateBadgeText}>Accurate</Text>
                                            </View>
                                            <Text style={styles.historyTime}>{formatTime(item.timestamp)}</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        ))
                    ) : (
                        <View style={styles.emptyHistory}>
                            <Text style={styles.emptyHistoryText}>No transcriptions yet</Text>
                            <Text style={styles.emptyHistorySubtext}>
                                Use the keyboard to start dictating
                            </Text>
                        </View>
                    )}
                </ScrollView>
            </SafeAreaView>

            <SidePanel
                visible={showSidePanel}
                onClose={() => setShowSidePanel(false)}
                userName={user?.name || undefined}
                userEmail={user?.email || undefined}
                isPro={subscription.isPro}
                onNavigate={(screen) => {
                    if (screen === 'Settings') {
                        navigation.navigate('Settings');
                    } else if (screen === 'Account') {
                        navigation.navigate('Account');
                    } else if (screen === 'Referral') {
                        navigation.navigate('Referral');
                    } else if (screen === 'Plans') {
                        navigation.navigate('Plans');
                    }
                }}
            />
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
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    menuButton: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
    },
    menuLine: {
        width: 20,
        height: 2,
        backgroundColor: '#1A1A1A',
        borderRadius: 1,
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    logo: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    logoPro: {
        fontSize: 18,
        fontWeight: '600',
        color: '#9966FF',
        marginLeft: 4,
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        padding: 16,
        paddingBottom: 40,
    },
    card: {
        backgroundColor: '#F0EBE3',
        borderRadius: 16,
        padding: 20,
        marginBottom: 12,
    },
    toggleCard: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 4,
    },
    cardSubtitle: {
        fontSize: 14,
        color: '#666666',
    },
    trialContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    trialIcon: {
        fontSize: 24,
        marginRight: 12,
    },
    trialTextContainer: {
        flex: 1,
    },
    trialText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1A1A1A',
        marginBottom: 8,
    },
    progressBar: {
        height: 6,
        backgroundColor: '#D9D4CC',
        borderRadius: 3,
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#9966FF',
        borderRadius: 3,
    },
    statsTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 16,
    },
    statsRow: {
        flexDirection: 'row',
    },
    statItem: {
        flex: 1,
    },
    statLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    statIcon: {
        fontSize: 14,
        marginRight: 6,
    },
    statLabel: {
        fontSize: 14,
        color: '#666666',
    },
    statValue: {
        fontSize: 32,
        fontWeight: '600',
        color: '#4CAF50',
    },
    statValuePurple: {
        fontSize: 32,
        fontWeight: '600',
        color: '#9966FF',
    },
    sectionHeader: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1A1A1A',
        marginTop: 24,
        marginBottom: 12,
    },
    historyItem: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
    },
    historyText: {
        fontSize: 16,
        color: '#1A1A1A',
        lineHeight: 24,
        marginBottom: 12,
    },
    historyMeta: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    accurateBadge: {
        backgroundColor: '#E8F5E9',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        marginRight: 8,
    },
    accurateBadgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#4CAF50',
    },
    historyTime: {
        fontSize: 14,
        color: '#999999',
    },
    emptyHistory: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyHistoryText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#666666',
        marginBottom: 8,
    },
    emptyHistorySubtext: {
        fontSize: 14,
        color: '#999999',
    },
    quotaHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    quotaTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1A1A1A',
    },
    quotaCount: {
        fontSize: 14,
        fontWeight: '500',
        color: '#666666',
    },
    quotaBarBg: {
        height: 8,
        backgroundColor: '#F0F0F0',
        borderRadius: 4,
        overflow: 'hidden',
    },
    quotaBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    quotaReset: {
        fontSize: 12,
        color: '#999999',
        marginTop: 8,
    },
    upgradePrompt: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 10,
        backgroundColor: '#F8F0FF',
        borderRadius: 8,
        padding: 10,
    },
    upgradePromptText: {
        fontSize: 13,
        color: '#9966FF',
        fontWeight: '500',
        flex: 1,
    },
    // Time Saved Card
    timeSavedCard: {
        backgroundColor: '#F8F0FF',
        borderRadius: 16,
        padding: 20,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    timeSavedIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#EDE0FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    timeSavedContent: {
        flex: 1,
    },
    timeSavedValue: {
        fontSize: 28,
        fontWeight: '700',
        color: '#9966FF',
    },
    timeSavedLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1A1A1A',
        marginTop: 2,
    },
    timeSavedSubtext: {
        fontSize: 12,
        color: '#888888',
        marginTop: 2,
    },
    timeSavedUpgrade: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EDE0FF',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 4,
    },
    timeSavedUpgradeText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#9966FF',
    },
    // Upgrade Prompts
    upgradePromptUrgent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 10,
        backgroundColor: '#E53935',
        borderRadius: 10,
        padding: 12,
    },
    upgradePromptUrgentText: {
        fontSize: 13,
        color: '#FFFFFF',
        fontWeight: '600',
        flex: 1,
    },
    upgradePromptWarning: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 10,
        backgroundColor: '#FFF3E0',
        borderRadius: 8,
        padding: 10,
    },
    upgradePromptWarningText: {
        fontSize: 13,
        color: '#E65100',
        fontWeight: '500',
        flex: 1,
    },
});
