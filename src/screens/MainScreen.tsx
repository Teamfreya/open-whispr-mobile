import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    Modal,
    TextInput,
    Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RecordButton } from '../components/RecordButton';
import { TranscriptionCard } from '../components/TranscriptionCard';
import { useRecording } from '../hooks/useRecording';
import { useApp } from '../context/AppContext';

export default function MainScreen() {
    const { settings, updateSettings, transcriptions, clearHistory } = useApp();
    const { state, transcribedText, error, duration, startRecording, stopRecording } = useRecording();
    const [showSettings, setShowSettings] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [apiKey, setApiKey] = useState(settings.openaiApiKey);

    const handleRecordPress = () => {
        if (state === 'idle' || state === 'error') {
            startRecording();
        } else if (state === 'recording') {
            stopRecording();
        }
    };

    const handleSaveSettings = async () => {
        await updateSettings({ openaiApiKey: apiKey });
        setShowSettings(false);
        Alert.alert('Success', 'Settings saved successfully');
    };

    const handleClearHistory = () => {
        Alert.alert(
            'Clear History',
            'Are you sure you want to clear all transcriptions?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: async () => {
                        await clearHistory();
                        setShowHistory(false);
                    },
                },
            ]
        );
    };

    return (
        <LinearGradient colors={['#1e1b4b', '#312e81', '#4c1d95'] as const} style={styles.gradient}>
            <SafeAreaView style={styles.container} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>OpenWhispr</Text>
                    <Text style={styles.subtitle}>Voice to Text</Text>
                    <View style={styles.headerButtons}>
                        <Pressable onPress={() => setShowHistory(true)} style={styles.headerButton}>
                            <Text style={styles.headerButtonText}>History</Text>
                        </Pressable>
                        <Pressable onPress={() => setShowSettings(true)} style={styles.headerButton}>
                            <Text style={styles.headerButtonText}>Settings</Text>
                        </Pressable>
                    </View>
                </View>

                {/* Main Content */}
                <View style={styles.content}>
                    {/* Error Message */}
                    {error && (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    )}

                    {/* Transcription Result */}
                    {transcribedText && (
                        <View style={styles.resultContainer}>
                            <Text style={styles.resultLabel}>Transcription:</Text>
                            <ScrollView style={styles.resultScroll}>
                                <Text style={styles.resultText}>{transcribedText}</Text>
                            </ScrollView>
                            <Text style={styles.copiedHint}>✓ Copied to clipboard</Text>
                        </View>
                    )}

                    {/* Record Button */}
                    <View style={styles.recordButtonContainer}>
                        <RecordButton state={state} duration={duration} onPress={handleRecordPress} />
                    </View>

                    {/* Instructions */}
                    {state === 'idle' && !transcribedText && !error && (
                        <View style={styles.instructions}>
                            <Text style={styles.instructionText}>
                                Tap the button to start recording
                            </Text>
                            <Text style={styles.instructionSubtext}>
                                Your voice will be converted to text
                            </Text>
                        </View>
                    )}
                </View>

                {/* Settings Modal */}
                <Modal
                    visible={showSettings}
                    animationType="slide"
                    presentationStyle="pageSheet"
                    onRequestClose={() => setShowSettings(false)}
                >
                    <LinearGradient colors={['#1e1b4b', '#312e81'] as const} style={styles.modalGradient}>
                        <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Settings</Text>
                                <Pressable onPress={() => setShowSettings(false)}>
                                    <Text style={styles.closeButton}>Done</Text>
                                </Pressable>
                            </View>

                            <ScrollView style={styles.modalContent}>
                                <View style={styles.settingSection}>
                                    <Text style={styles.settingLabel}>OpenAI API Key</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={apiKey}
                                        onChangeText={setApiKey}
                                        placeholder="sk-..."
                                        placeholderTextColor="rgba(255, 255, 255, 0.3)"
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                    />
                                    <Text style={styles.settingHint}>
                                        Required for voice transcription. Get your key from platform.openai.com
                                    </Text>
                                </View>

                                <Pressable style={styles.saveButton} onPress={handleSaveSettings}>
                                    <LinearGradient
                                        colors={['#8b5cf6', '#7c3aed'] as const}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={styles.saveButtonGradient}
                                    >
                                        <Text style={styles.saveButtonText}>Save Settings</Text>
                                    </LinearGradient>
                                </Pressable>
                            </ScrollView>
                        </SafeAreaView>
                    </LinearGradient>
                </Modal>

                {/* History Modal */}
                <Modal
                    visible={showHistory}
                    animationType="slide"
                    presentationStyle="pageSheet"
                    onRequestClose={() => setShowHistory(false)}
                >
                    <LinearGradient colors={['#1e1b4b', '#312e81'] as const} style={styles.modalGradient}>
                        <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>History</Text>
                                <View style={styles.modalHeaderButtons}>
                                    {transcriptions.length > 0 && (
                                        <Pressable onPress={handleClearHistory} style={styles.clearButton}>
                                            <Text style={styles.clearButtonText}>Clear</Text>
                                        </Pressable>
                                    )}
                                    <Pressable onPress={() => setShowHistory(false)}>
                                        <Text style={styles.closeButton}>Done</Text>
                                    </Pressable>
                                </View>
                            </View>

                            <ScrollView style={styles.modalContent}>
                                {transcriptions.length === 0 ? (
                                    <View style={styles.emptyState}>
                                        <Text style={styles.emptyStateText}>No transcriptions yet</Text>
                                        <Text style={styles.emptyStateSubtext}>
                                            Start recording to see your history
                                        </Text>
                                    </View>
                                ) : (
                                    transcriptions.map((t, index) => (
                                        <TranscriptionCard key={t.id} text={t.text} index={index} />
                                    ))
                                )}
                            </ScrollView>
                        </SafeAreaView>
                    </LinearGradient>
                </Modal>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    gradient: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 16,
    },
    title: {
        fontSize: 36,
        fontWeight: '800',
        color: '#ffffff',
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 18,
        fontWeight: '500',
        color: '#ffffff',
        opacity: 0.7,
        marginBottom: 16,
    },
    headerButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    headerButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    headerButtonText: {
        color: '#ffffff',
        fontSize: 14,
        fontWeight: '600',
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
    },
    errorContainer: {
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.3)',
    },
    errorText: {
        color: '#fca5a5',
        fontSize: 14,
        lineHeight: 20,
    },
    resultContainer: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    resultLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#ffffff',
        opacity: 0.7,
        marginBottom: 12,
    },
    resultScroll: {
        maxHeight: 150,
    },
    resultText: {
        fontSize: 18,
        color: '#ffffff',
        lineHeight: 28,
    },
    copiedHint: {
        fontSize: 12,
        color: '#10b981',
        marginTop: 12,
        fontWeight: '600',
    },
    recordButtonContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    instructions: {
        alignItems: 'center',
        paddingBottom: 40,
    },
    instructionText: {
        fontSize: 16,
        color: '#ffffff',
        opacity: 0.8,
        marginBottom: 8,
    },
    instructionSubtext: {
        fontSize: 14,
        color: '#ffffff',
        opacity: 0.5,
    },
    modalGradient: {
        flex: 1,
    },
    modalContainer: {
        flex: 1,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#ffffff',
    },
    modalHeaderButtons: {
        flexDirection: 'row',
        gap: 16,
    },
    closeButton: {
        fontSize: 16,
        fontWeight: '600',
        color: '#8b5cf6',
    },
    clearButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
        borderRadius: 8,
    },
    clearButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#ef4444',
    },
    modalContent: {
        flex: 1,
        padding: 24,
    },
    settingSection: {
        marginBottom: 24,
    },
    settingLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#ffffff',
        marginBottom: 8,
    },
    input: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        color: '#ffffff',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    settingHint: {
        fontSize: 12,
        color: '#ffffff',
        opacity: 0.5,
        marginTop: 8,
        lineHeight: 18,
    },
    saveButton: {
        borderRadius: 12,
        overflow: 'hidden',
        marginTop: 8,
    },
    saveButtonGradient: {
        paddingVertical: 16,
        alignItems: 'center',
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#ffffff',
    },
    emptyState: {
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyStateText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#ffffff',
        opacity: 0.7,
        marginBottom: 8,
    },
    emptyStateSubtext: {
        fontSize: 14,
        color: '#ffffff',
        opacity: 0.5,
    },
});
