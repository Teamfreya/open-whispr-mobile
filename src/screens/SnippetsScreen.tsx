import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Alert,
    TextInput,
    Modal,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { SharedDefaults } from '../utils/SharedDefaults';

interface Snippet {
    id: string;
    trigger: string;
    expansion: string;
    createdAt: string;
}

const SNIPPETS_KEY = 'aivoSnippets';

export default function SnippetsScreen() {
    const [snippets, setSnippets] = useState<Snippet[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [editingSnippet, setEditingSnippet] = useState<Snippet | null>(null);
    const [trigger, setTrigger] = useState('');
    const [expansion, setExpansion] = useState('');

    useFocusEffect(
        useCallback(() => {
            loadSnippets();
        }, [])
    );

    const loadSnippets = async () => {
        try {
            const json = await SharedDefaults.getValue(SNIPPETS_KEY);
            if (json) {
                const parsed: Snippet[] = JSON.parse(json);
                setSnippets(parsed.sort((a, b) => a.trigger.localeCompare(b.trigger)));
            }
        } catch (err) {
            console.error('Failed to load snippets:', err);
        }
    };

    const saveSnippets = async (updated: Snippet[]) => {
        try {
            await SharedDefaults.setValue(SNIPPETS_KEY, JSON.stringify(updated));
            setSnippets(updated.sort((a, b) => a.trigger.localeCompare(b.trigger)));
        } catch (err) {
            console.error('Failed to save snippets:', err);
        }
    };

    const openAddModal = () => {
        setEditingSnippet(null);
        setTrigger('');
        setExpansion('');
        setShowModal(true);
    };

    const openEditModal = (snippet: Snippet) => {
        setEditingSnippet(snippet);
        setTrigger(snippet.trigger);
        setExpansion(snippet.expansion);
        setShowModal(true);
    };

    const handleSave = () => {
        const trimmedTrigger = trigger.trim();
        const trimmedExpansion = expansion.trim();
        if (!trimmedTrigger || !trimmedExpansion) return;

        // Check for duplicate triggers (exclude current snippet if editing)
        const isDuplicate = snippets.some(
            s => s.trigger.toLowerCase() === trimmedTrigger.toLowerCase() &&
                 s.id !== editingSnippet?.id
        );
        if (isDuplicate) {
            Alert.alert('Duplicate', `A snippet with trigger "${trimmedTrigger}" already exists.`);
            return;
        }

        if (editingSnippet) {
            // Update existing
            const updated = snippets.map(s =>
                s.id === editingSnippet.id
                    ? { ...s, trigger: trimmedTrigger, expansion: trimmedExpansion }
                    : s
            );
            saveSnippets(updated);
        } else {
            // Add new
            const snippet: Snippet = {
                id: Date.now().toString(),
                trigger: trimmedTrigger,
                expansion: trimmedExpansion,
                createdAt: new Date().toISOString(),
            };
            saveSnippets([...snippets, snippet]);
        }

        setTrigger('');
        setExpansion('');
        setEditingSnippet(null);
        setShowModal(false);
    };

    const handleDelete = (id: string) => {
        const snippet = snippets.find(s => s.id === id);
        Alert.alert(
            'Remove snippet',
            `Remove "${snippet?.trigger}" snippet?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => saveSnippets(snippets.filter(s => s.id !== id)),
                },
            ]
        );
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Snippets</Text>
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.contentContainer}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Description */}
                    <Text style={styles.description}>
                        Create shortcuts for phrases you use often. When you say the trigger phrase, Aivo replaces it with your snippet text.
                    </Text>

                    {/* Snippet count */}
                    <Text style={styles.sectionLabel}>
                        Your snippets ({snippets.length})
                    </Text>

                    {snippets.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Text style={styles.emptyIcon}>✂️</Text>
                            <Text style={styles.emptyTitle}>No snippets yet</Text>
                            <Text style={styles.emptyDesc}>
                                Tap the + button to create a snippet. Say the trigger phrase while recording and it will be replaced automatically.
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.card}>
                            {snippets.map((snippet, index) => (
                                <View key={snippet.id}>
                                    <Pressable
                                        style={styles.snippetRow}
                                        onPress={() => openEditModal(snippet)}
                                    >
                                        <View style={styles.snippetText}>
                                            <Text style={styles.triggerText} numberOfLines={1}>
                                                {snippet.trigger}
                                            </Text>
                                            <Text style={styles.arrowText}> → </Text>
                                            <Text style={styles.expansionText} numberOfLines={2}>
                                                {snippet.expansion}
                                            </Text>
                                        </View>
                                        <Pressable
                                            onPress={() => handleDelete(snippet.id)}
                                            hitSlop={8}
                                            style={styles.deleteButton}
                                        >
                                            <Feather name="x" size={18} color="#999" />
                                        </Pressable>
                                    </Pressable>
                                    {index < snippets.length - 1 && <View style={styles.divider} />}
                                </View>
                            ))}
                        </View>
                    )}

                    <View style={{ height: 100 }} />
                </ScrollView>

                {/* Floating Add Button */}
                <Pressable
                    style={styles.fab}
                    onPress={openAddModal}
                >
                    <Feather name="plus" size={28} color="#FFFFFF" />
                </Pressable>

                {/* Add/Edit Snippet Modal */}
                <Modal
                    visible={showModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowModal(false)}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.modalOverlay}
                    >
                        <Pressable
                            style={styles.modalOverlayPressable}
                            onPress={() => setShowModal(false)}
                        >
                            <Pressable style={styles.modalContent} onPress={() => {}}>
                                <Text style={styles.modalTitle}>
                                    {editingSnippet ? 'Edit snippet' : 'Add snippet'}
                                </Text>

                                <Text style={styles.inputLabel}>When I say...</Text>
                                <TextInput
                                    style={styles.modalInput}
                                    placeholder='e.g. "my email address"'
                                    placeholderTextColor="#999"
                                    value={trigger}
                                    onChangeText={setTrigger}
                                    autoFocus
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />

                                <Text style={styles.inputLabel}>Replace with...</Text>
                                <TextInput
                                    style={[styles.modalInput, styles.modalInputMultiline]}
                                    placeholder='e.g. "john@example.com"'
                                    placeholderTextColor="#999"
                                    value={expansion}
                                    onChangeText={setExpansion}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    multiline
                                    numberOfLines={3}
                                />

                                <View style={styles.modalButtons}>
                                    <Pressable
                                        style={styles.modalCancelButton}
                                        onPress={() => {
                                            setTrigger('');
                                            setExpansion('');
                                            setEditingSnippet(null);
                                            setShowModal(false);
                                        }}
                                    >
                                        <Text style={styles.modalCancelText}>Cancel</Text>
                                    </Pressable>
                                    <Pressable
                                        style={[
                                            styles.modalSaveButton,
                                            (!trigger.trim() || !expansion.trim()) && styles.modalSaveButtonDisabled,
                                        ]}
                                        onPress={handleSave}
                                        disabled={!trigger.trim() || !expansion.trim()}
                                    >
                                        <Text style={styles.modalSaveText}>
                                            {editingSnippet ? 'Save' : 'Add'}
                                        </Text>
                                    </Pressable>
                                </View>
                            </Pressable>
                        </Pressable>
                    </KeyboardAvoidingView>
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
    snippetRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    snippetText: {
        flex: 1,
        marginRight: 8,
    },
    triggerText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1A1A1A',
        marginBottom: 2,
    },
    arrowText: {
        fontSize: 14,
        color: '#999999',
        marginBottom: 2,
    },
    expansionText: {
        fontSize: 14,
        color: '#666666',
        lineHeight: 20,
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
    },
    modalOverlayPressable: {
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
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '500',
        color: '#888888',
        marginBottom: 6,
        marginLeft: 4,
    },
    modalInput: {
        backgroundColor: '#F5F3F0',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: '#1A1A1A',
        marginBottom: 16,
    },
    modalInputMultiline: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 4,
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
    modalSaveButton: {
        flex: 1,
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    modalSaveButtonDisabled: {
        opacity: 0.4,
    },
    modalSaveText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
    },
});
