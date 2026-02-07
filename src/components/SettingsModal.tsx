import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    Modal,
    TextInput,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { LANGUAGES, Language } from '../types';
import { useTranslation } from '../utils/i18n';

interface SettingsModalProps {
    visible: boolean;
    onClose: () => void;
}

export default function SettingsModal({ visible, onClose }: SettingsModalProps) {
    const { settings, updateSettings } = useApp();
    const { translations: t } = useTranslation(settings.primaryLanguage);
    const [apiKey, setApiKey] = useState(settings.openaiApiKey);

    const handleSave = async () => {
        await updateSettings({ openaiApiKey: apiKey });
        onClose();
    };

    const toggleLanguage = (lang: Language) => {
        const newLanguages = settings.selectedLanguages.includes(lang)
            ? settings.selectedLanguages.filter(l => l !== lang)
            : [...settings.selectedLanguages, lang];

        if (newLanguages.length > 0) {
            updateSettings({ selectedLanguages: newLanguages });
        }
    };

    const setPrimaryLanguage = (lang: Language) => {
        updateSettings({
            primaryLanguage: lang,
            selectedLanguages: settings.selectedLanguages.includes(lang)
                ? settings.selectedLanguages
                : [...settings.selectedLanguages, lang]
        });
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.title}>Settings</Text>
                        <Pressable style={styles.closeButton} onPress={onClose}>
                            <Text style={styles.closeButtonText}>✕</Text>
                        </Pressable>
                    </View>

                    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                        {/* API Key Section */}
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>OpenAI API Key</Text>
                            <Text style={styles.sectionDescription}>
                                Required for voice transcription. Get your key from platform.openai.com
                            </Text>
                            <TextInput
                                style={styles.input}
                                value={apiKey}
                                onChangeText={setApiKey}
                                placeholder="sk-..."
                                placeholderTextColor="#999"
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>

                        {/* Languages Section */}
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Languages</Text>
                            <Text style={styles.sectionDescription}>
                                Select your languages. Long-press to set as primary (for UI).
                            </Text>
                            <View style={styles.languageList}>
                                {Object.values(LANGUAGES).map((lang) => (
                                    <Pressable
                                        key={lang.code}
                                        style={[
                                            styles.languageButton,
                                            settings.selectedLanguages.includes(lang.code) && styles.languageButtonActive,
                                            settings.primaryLanguage === lang.code && styles.languageButtonPrimary,
                                        ]}
                                        onPress={() => toggleLanguage(lang.code)}
                                        onLongPress={() => setPrimaryLanguage(lang.code)}
                                    >
                                        <Text style={styles.languageFlag}>{lang.flag}</Text>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.languageName}>{lang.nativeName}</Text>
                                            {settings.primaryLanguage === lang.code && (
                                                <Text style={styles.primaryLabel}>Primary (UI Language)</Text>
                                            )}
                                        </View>
                                        {settings.selectedLanguages.includes(lang.code) && (
                                            <View style={styles.checkmark}>
                                                <Text style={styles.checkmarkText}>✓</Text>
                                            </View>
                                        )}
                                    </Pressable>
                                ))}
                            </View>
                        </View>

                        {/* Save Button */}
                        <Pressable style={styles.saveButton} onPress={handleSave}>
                            <Text style={styles.saveButtonText}>Save Settings</Text>
                        </Pressable>
                    </ScrollView>
                </SafeAreaView>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFEB',
    },
    safeArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E0E0E0',
    },
    title: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    closeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#E0E0E0',
    },
    closeButtonText: {
        fontSize: 20,
        color: '#1A1A1A',
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
    },
    section: {
        marginTop: 32,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 8,
    },
    sectionDescription: {
        fontSize: 14,
        color: '#666666',
        lineHeight: 20,
        marginBottom: 16,
    },
    input: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        fontSize: 16,
        color: '#1A1A1A',
        borderWidth: 2,
        borderColor: '#E0E0E0',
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
        borderColor: '#E0E0E0',
    },
    languageButtonActive: {
        borderColor: '#F0D7FF',
        backgroundColor: '#F0D7FF',
    },
    languageButtonPrimary: {
        borderColor: '#1A1A1A',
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
        color: '#1A1A1A',
        marginTop: 2,
        opacity: 0.6,
    },
    checkmark: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#1A1A1A',
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkmarkText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },
    saveButton: {
        backgroundColor: '#F0D7FF',
        borderRadius: 100,
        paddingVertical: 18,
        alignItems: 'center',
        marginTop: 32,
        marginBottom: 40,
    },
    saveButtonText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A1A1A',
    },
});
