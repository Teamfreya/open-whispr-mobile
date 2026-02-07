import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Alert,
    TextInput,
    Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { SharedDefaults } from '../utils/SharedDefaults';

interface DictionaryEntry {
    id: string;
    word: string;
    createdAt: string;
}

interface LearnedWord {
    word: string;
    corrections: string[]; // Original mistranscriptions that were corrected to this word
}

const DICTIONARY_KEY = 'aivoDictionary';
const LEARNED_WORDS_KEY = 'aivoLearnedWords';

export default function DictionaryScreen() {
    const [entries, setEntries] = useState<DictionaryEntry[]>([]);
    const [learnedWords, setLearnedWords] = useState<LearnedWord[]>([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newWord, setNewWord] = useState('');

    useFocusEffect(
        useCallback(() => {
            loadDictionary();
            loadLearnedWords();
        }, [])
    );

    const loadDictionary = async () => {
        try {
            const json = await SharedDefaults.getValue(DICTIONARY_KEY);
            if (json) {
                const parsed: DictionaryEntry[] = JSON.parse(json);
                setEntries(parsed.sort((a, b) => a.word.localeCompare(b.word)));
            }
        } catch (err) {
            console.error('Failed to load dictionary:', err);
        }
    };

    const saveDictionary = async (updated: DictionaryEntry[]) => {
        try {
            await SharedDefaults.setValue(DICTIONARY_KEY, JSON.stringify(updated));
            setEntries(updated.sort((a, b) => a.word.localeCompare(b.word)));
        } catch (err) {
            console.error('Failed to save dictionary:', err);
        }
    };

    const loadLearnedWords = async () => {
        try {
            const json = await SharedDefaults.getValue(LEARNED_WORDS_KEY);
            if (json) {
                const parsed = JSON.parse(json) as Record<string, string[]>;
                const words: LearnedWord[] = Object.entries(parsed).map(([word, corrections]) => ({
                    word,
                    corrections,
                }));
                setLearnedWords(words.sort((a, b) => a.word.localeCompare(b.word)));
            } else {
                setLearnedWords([]);
            }
        } catch (err) {
            console.error('Failed to load learned words:', err);
            setLearnedWords([]);
        }
    };

    const deleteLearnedWord = async (wordToDelete: string) => {
        try {
            const json = await SharedDefaults.getValue(LEARNED_WORDS_KEY);
            if (json) {
                const parsed = JSON.parse(json) as Record<string, string[]>;
                delete parsed[wordToDelete];
                await SharedDefaults.setValue(LEARNED_WORDS_KEY, JSON.stringify(parsed));
                loadLearnedWords();
            }
        } catch (err) {
            console.error('Failed to delete learned word:', err);
        }
    };

    const handleDeleteLearnedWord = (word: string) => {
        Alert.alert(
            'Remove learned word',
            `Remove "${word}" from learned words? Aivo will no longer prioritize this word in transcription.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => deleteLearnedWord(word),
                },
            ]
        );
    };

    const clearAllLearnedWords = () => {
        Alert.alert(
            'Clear all learned words',
            'This will remove all auto-learned vocabulary. Are you sure?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear All',
                    style: 'destructive',
                    onPress: async () => {
                        await SharedDefaults.removeValue(LEARNED_WORDS_KEY);
                        setLearnedWords([]);
                    },
                },
            ]
        );
    };

    const handleAdd = () => {
        const trimmed = newWord.trim();
        if (!trimmed) return;

        // Check for duplicates
        if (entries.some(e => e.word.toLowerCase() === trimmed.toLowerCase())) {
            Alert.alert('Duplicate', `"${trimmed}" is already in your dictionary.`);
            return;
        }

        const entry: DictionaryEntry = {
            id: Date.now().toString(),
            word: trimmed,
            createdAt: new Date().toISOString(),
        };

        saveDictionary([...entries, entry]);
        setNewWord('');
        setShowAddModal(false);
    };

    const handleDelete = (id: string) => {
        const entry = entries.find(e => e.id === id);
        Alert.alert(
            'Remove word',
            `Remove "${entry?.word}" from your dictionary?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => saveDictionary(entries.filter(e => e.id !== id)),
                },
            ]
        );
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Dictionary</Text>
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.contentContainer}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Description */}
                    <Text style={styles.description}>
                        Add words that Aivo should learn — names, acronyms, jargon, or any tricky terms. These will be preserved exactly as written during transcription.
                    </Text>

                    {/* Word count */}
                    <Text style={styles.sectionLabel}>
                        Your words ({entries.length})
                    </Text>

                    {entries.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Text style={styles.emptyIcon}>📖</Text>
                            <Text style={styles.emptyTitle}>No words yet</Text>
                            <Text style={styles.emptyDesc}>
                                Tap the + button to add words to your personal dictionary.
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.card}>
                            {entries.map((entry, index) => (
                                <View key={entry.id}>
                                    <View style={styles.wordRow}>
                                        <Text style={styles.wordText}>{entry.word}</Text>
                                        <Pressable
                                            onPress={() => handleDelete(entry.id)}
                                            hitSlop={8}
                                            style={styles.deleteButton}
                                        >
                                            <Feather name="x" size={18} color="#999" />
                                        </Pressable>
                                    </View>
                                    {index < entries.length - 1 && <View style={styles.divider} />}
                                </View>
                            ))}
                        </View>
                    )}

                    {/* Learned Words Section */}
                    <View style={styles.learnedSection}>
                        <View style={styles.learnedHeader}>
                            <Text style={styles.sectionLabel}>
                                Learned from corrections ({learnedWords.length})
                            </Text>
                            {learnedWords.length > 0 && (
                                <Pressable onPress={clearAllLearnedWords} hitSlop={8}>
                                    <Text style={styles.clearAllText}>Clear all</Text>
                                </Pressable>
                            )}
                        </View>

                        <Text style={styles.learnedDescription}>
                            Words Aivo learned when you corrected transcriptions. These help improve future accuracy.
                        </Text>

                        {learnedWords.length === 0 ? (
                            <View style={styles.emptyLearnedCard}>
                                <Text style={styles.emptyLearnedText}>
                                    No words learned yet. When you correct a transcription, Aivo will remember it here.
                                </Text>
                            </View>
                        ) : (
                            <View style={styles.card}>
                                {learnedWords.map((item, index) => (
                                    <View key={item.word}>
                                        <View style={styles.learnedWordRow}>
                                            <View style={styles.learnedWordInfo}>
                                                <Text style={styles.wordText}>{item.word}</Text>
                                                <Text style={styles.correctionsText}>
                                                    from: {item.corrections.join(', ')}
                                                </Text>
                                            </View>
                                            <Pressable
                                                onPress={() => handleDeleteLearnedWord(item.word)}
                                                hitSlop={8}
                                                style={styles.deleteButton}
                                            >
                                                <Feather name="x" size={18} color="#999" />
                                            </Pressable>
                                        </View>
                                        {index < learnedWords.length - 1 && <View style={styles.divider} />}
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>

                    <View style={{ height: 100 }} />
                </ScrollView>

                {/* Floating Add Button */}
                <Pressable
                    style={styles.fab}
                    onPress={() => setShowAddModal(true)}
                >
                    <Feather name="plus" size={28} color="#FFFFFF" />
                </Pressable>

                {/* Add Word Modal */}
                <Modal
                    visible={showAddModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowAddModal(false)}
                >
                    <Pressable
                        style={styles.modalOverlay}
                        onPress={() => setShowAddModal(false)}
                    >
                        <Pressable style={styles.modalContent} onPress={() => {}}>
                            <Text style={styles.modalTitle}>Add word</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="e.g. Aivo, SQL, Trysil..."
                                placeholderTextColor="#999"
                                value={newWord}
                                onChangeText={setNewWord}
                                autoFocus
                                autoCapitalize="none"
                                autoCorrect={false}
                                returnKeyType="done"
                                onSubmitEditing={handleAdd}
                            />
                            <View style={styles.modalButtons}>
                                <Pressable
                                    style={styles.modalCancelButton}
                                    onPress={() => {
                                        setNewWord('');
                                        setShowAddModal(false);
                                    }}
                                >
                                    <Text style={styles.modalCancelText}>Cancel</Text>
                                </Pressable>
                                <Pressable
                                    style={[
                                        styles.modalAddButton,
                                        !newWord.trim() && styles.modalAddButtonDisabled,
                                    ]}
                                    onPress={handleAdd}
                                    disabled={!newWord.trim()}
                                >
                                    <Text style={styles.modalAddText}>Add</Text>
                                </Pressable>
                            </View>
                        </Pressable>
                    </Pressable>
                </Modal>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F3F0',
    },
    safeArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1A1A1A',
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    description: {
        fontSize: 14,
        color: '#666666',
        lineHeight: 20,
        marginBottom: 20,
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: '#888888',
        marginBottom: 10,
        marginLeft: 4,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 4,
    },
    wordRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        paddingHorizontal: 16,
    },
    wordText: {
        fontSize: 16,
        color: '#1A1A1A',
        flex: 1,
    },
    deleteButton: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    divider: {
        height: 1,
        backgroundColor: '#F0EEEB',
        marginHorizontal: 16,
    },
    // Empty state
    emptyCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 40,
        alignItems: 'center',
    },
    emptyIcon: {
        fontSize: 40,
        marginBottom: 12,
    },
    emptyTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#1A1A1A',
        marginBottom: 8,
    },
    emptyDesc: {
        fontSize: 14,
        color: '#888888',
        textAlign: 'center',
        lineHeight: 20,
    },
    // FAB
    fab: {
        position: 'absolute',
        bottom: 32,
        right: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#1A1A1A',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 6,
    },
    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 24,
        width: '85%',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1A1A1A',
        marginBottom: 16,
    },
    modalInput: {
        backgroundColor: '#F5F3F0',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: '#1A1A1A',
        marginBottom: 20,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    modalCancelButton: {
        flex: 1,
        backgroundColor: '#F0EEEB',
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    modalCancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666666',
    },
    modalAddButton: {
        flex: 1,
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    modalAddButtonDisabled: {
        opacity: 0.4,
    },
    modalAddText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    // Learned words section
    learnedSection: {
        marginTop: 32,
    },
    learnedHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    learnedDescription: {
        fontSize: 13,
        color: '#888888',
        lineHeight: 18,
        marginBottom: 12,
        marginLeft: 4,
    },
    clearAllText: {
        fontSize: 14,
        color: '#FF6B6B',
        fontWeight: '500',
    },
    emptyLearnedCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 24,
        alignItems: 'center',
    },
    emptyLearnedText: {
        fontSize: 14,
        color: '#888888',
        textAlign: 'center',
        lineHeight: 20,
    },
    learnedWordRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    learnedWordInfo: {
        flex: 1,
        marginRight: 8,
    },
    correctionsText: {
        fontSize: 12,
        color: '#999999',
        marginTop: 2,
        fontStyle: 'italic',
    },
});
