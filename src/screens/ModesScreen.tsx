import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    TextInput,
    Modal,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { SharedDefaults } from '../utils/SharedDefaults';
import { DEFAULT_MODES, Mode } from '../utils/GeminiAPI';

// Known Feather icon names used by built-in modes
const FEATHER_ICONS = new Set([
    'crosshair', 'edit-3', 'briefcase', 'smile', 'file-text', 'list',
    'star', 'zap', 'book', 'mic', 'globe', 'hash', 'type', 'bold',
]);

function ModeIcon({ icon, size = 24 }: { icon: string; size?: number }) {
    if (FEATHER_ICONS.has(icon)) {
        return <Feather name={icon as any} size={size} color="#555" />;
    }
    return <Text style={{ fontSize: size }}>{icon}</Text>;
}

export default function ModesScreen() {
    const [modes, setModes] = useState<Mode[]>(DEFAULT_MODES);
    const [selectedModeId, setSelectedModeId] = useState<string>('accurate');
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingMode, setEditingMode] = useState<Mode | null>(null);
    const [newModeName, setNewModeName] = useState('');
    const [newModePrompt, setNewModePrompt] = useState('');
    const [newModeIcon, setNewModeIcon] = useState('zap');

    useEffect(() => {
        loadModes();
    }, []);

    const loadModes = async () => {
        try {
            // Load selected mode
            const savedModeId = await SharedDefaults.getValue('aivoSelectedMode');
            if (savedModeId) {
                setSelectedModeId(savedModeId);
            }

            // Load custom modes
            const customModesJson = await SharedDefaults.getValue('aivoCustomModes');
            if (customModesJson) {
                const customModes = JSON.parse(customModesJson);
                setModes([...DEFAULT_MODES, ...customModes]);
            }
        } catch (err) {
            console.error('Failed to load modes:', err);
        }
    };

    const selectMode = async (modeId: string) => {
        setSelectedModeId(modeId);
        await SharedDefaults.setValue('aivoSelectedMode', modeId);
        console.log('📋 Selected mode:', modeId);
    };

    const saveCustomModes = async (customModes: Mode[]) => {
        try {
            await SharedDefaults.setValue('aivoCustomModes', JSON.stringify(customModes));
        } catch (err) {
            console.error('Failed to save custom modes:', err);
        }
    };

    const handleAddMode = async () => {
        if (!newModeName.trim()) {
            Alert.alert('Error', 'Please enter a mode name');
            return;
        }
        if (!newModePrompt.trim()) {
            Alert.alert('Error', 'Please enter a system prompt');
            return;
        }

        const newMode: Mode = {
            id: `custom-${Date.now()}`,
            name: newModeName.trim(),
            icon: newModeIcon || 'zap',
            description: 'Custom mode',
            systemPrompt: newModePrompt.trim(),
            isBuiltIn: false,
        };

        const customModes = modes.filter(m => !m.isBuiltIn);
        const updatedCustomModes = [...customModes, newMode];

        setModes([...DEFAULT_MODES, ...updatedCustomModes]);
        await saveCustomModes(updatedCustomModes);

        setNewModeName('');
        setNewModePrompt('');
        setNewModeIcon('zap');
        setShowAddModal(false);
    };

    const handleEditMode = async () => {
        if (!editingMode) return;

        const updatedMode: Mode = {
            ...editingMode,
            name: newModeName.trim() || editingMode.name,
            icon: newModeIcon || editingMode.icon,
            systemPrompt: newModePrompt.trim() || editingMode.systemPrompt,
        };

        const customModes = modes.filter(m => !m.isBuiltIn && m.id !== editingMode.id);
        const updatedCustomModes = [...customModes, updatedMode];

        setModes([...DEFAULT_MODES, ...updatedCustomModes]);
        await saveCustomModes(updatedCustomModes);

        setEditingMode(null);
        setNewModeName('');
        setNewModePrompt('');
        setNewModeIcon('zap');
        setShowAddModal(false);
    };

    const handleDeleteMode = async (mode: Mode) => {
        Alert.alert(
            'Delete Mode',
            `Are you sure you want to delete "${mode.name}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        const customModes = modes.filter(m => !m.isBuiltIn && m.id !== mode.id);
                        setModes([...DEFAULT_MODES, ...customModes]);
                        await saveCustomModes(customModes);

                        // If deleted mode was selected, switch to accurate
                        if (selectedModeId === mode.id) {
                            selectMode('accurate');
                        }
                    },
                },
            ]
        );
    };

    const openEditModal = (mode: Mode) => {
        setEditingMode(mode);
        setNewModeName(mode.name);
        setNewModePrompt(mode.systemPrompt);
        setNewModeIcon(mode.icon);
        setShowAddModal(true);
    };

    const openAddModal = () => {
        setEditingMode(null);
        setNewModeName('');
        setNewModePrompt('');
        setNewModeIcon('zap');
        setShowAddModal(true);
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Modes</Text>
                    <Pressable style={styles.addButton} onPress={openAddModal}>
                        <Text style={styles.addButtonText}>+</Text>
                    </Pressable>
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.contentContainer}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Active Mode Card */}
                    <View style={styles.activeCard}>
                        <Text style={styles.activeLabel}>Active Mode</Text>
                        <View style={styles.activeModeRow}>
                            <View style={{ marginRight: 12 }}>
                                <ModeIcon icon={modes.find(m => m.id === selectedModeId)?.icon || 'crosshair'} size={28} />
                            </View>
                            <Text style={styles.activeModeName}>
                                {modes.find(m => m.id === selectedModeId)?.name || 'Accurate'}
                            </Text>
                        </View>
                    </View>

                    {/* Built-in Modes */}
                    <Text style={styles.sectionHeader}>Built-in Modes</Text>
                    {modes.filter(m => m.isBuiltIn).map((mode) => (
                        <Pressable
                            key={mode.id}
                            style={[
                                styles.modeCard,
                                selectedModeId === mode.id && styles.modeCardSelected,
                            ]}
                            onPress={() => selectMode(mode.id)}
                        >
                            <View style={styles.modeIconContainer}>
                                <ModeIcon icon={mode.icon} />
                            </View>
                            <View style={styles.modeInfo}>
                                <Text style={styles.modeName}>{mode.name}</Text>
                                <Text style={styles.modeDescription}>{mode.description}</Text>
                            </View>
                            {selectedModeId === mode.id && (
                                <View style={styles.checkmark}>
                                    <Feather name="check" size={16} color="#FFFFFF" />
                                </View>
                            )}
                        </Pressable>
                    ))}

                    {/* Custom Modes */}
                    {modes.filter(m => !m.isBuiltIn).length > 0 && (
                        <>
                            <Text style={styles.sectionHeader}>Custom Modes</Text>
                            {modes.filter(m => !m.isBuiltIn).map((mode) => (
                                <Pressable
                                    key={mode.id}
                                    style={[
                                        styles.modeCard,
                                        selectedModeId === mode.id && styles.modeCardSelected,
                                    ]}
                                    onPress={() => selectMode(mode.id)}
                                    onLongPress={() => openEditModal(mode)}
                                >
                                    <View style={styles.modeIconContainer}>
                                        <ModeIcon icon={mode.icon} />
                                    </View>
                                    <View style={styles.modeInfo}>
                                        <Text style={styles.modeName}>{mode.name}</Text>
                                        <Text style={styles.modeDescription} numberOfLines={2}>
                                            {mode.systemPrompt}
                                        </Text>
                                    </View>
                                    {selectedModeId === mode.id ? (
                                        <View style={styles.checkmark}>
                                            <Feather name="check" size={16} color="#FFFFFF" />
                                        </View>
                                    ) : (
                                        <Pressable
                                            style={styles.deleteButton}
                                            onPress={() => handleDeleteMode(mode)}
                                        >
                                            <Text style={styles.deleteButtonText}>×</Text>
                                        </Pressable>
                                    )}
                                </Pressable>
                            ))}
                        </>
                    )}

                    {/* Add Mode Card */}
                    <Pressable style={styles.addModeCard} onPress={openAddModal}>
                        <Text style={styles.addModeIcon}>+</Text>
                        <Text style={styles.addModeText}>Create Custom Mode</Text>
                    </Pressable>

                    <Text style={styles.helpText}>
                        Tap to select a mode. Long-press custom modes to edit.
                    </Text>
                </ScrollView>
            </SafeAreaView>

            {/* Add/Edit Mode Modal */}
            <Modal
                visible={showAddModal}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setShowAddModal(false)}
            >
                <View style={styles.modalContainer}>
                    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                {editingMode ? 'Edit Mode' : 'Create Mode'}
                            </Text>
                            <Pressable
                                style={styles.closeButton}
                                onPress={() => setShowAddModal(false)}
                            >
                                <Feather name="x" size={20} color="#1A1A1A" />
                            </Pressable>
                        </View>

                        <ScrollView style={styles.modalContent}>
                            <Text style={styles.inputLabel}>Icon name</Text>
                            <Text style={styles.inputHint}>
                                Feather icon name (e.g. star, zap, book, mic, globe, hash, type, bold)
                            </Text>
                            <TextInput
                                style={styles.input}
                                value={newModeIcon}
                                onChangeText={setNewModeIcon}
                                placeholder="zap"
                                placeholderTextColor="#999"
                                autoCapitalize="none"
                            />

                            <Text style={styles.inputLabel}>Mode Name</Text>
                            <TextInput
                                style={styles.input}
                                value={newModeName}
                                onChangeText={setNewModeName}
                                placeholder="e.g., Email Writer"
                                placeholderTextColor="#999"
                            />

                            <Text style={styles.inputLabel}>System Prompt</Text>
                            <Text style={styles.inputHint}>
                                Instructions for how to transform the transcription
                            </Text>
                            <TextInput
                                style={[styles.input, styles.promptInput]}
                                value={newModePrompt}
                                onChangeText={setNewModePrompt}
                                placeholder="e.g., Rewrite the following text as a professional email..."
                                placeholderTextColor="#999"
                                multiline
                                numberOfLines={6}
                                textAlignVertical="top"
                            />

                            <Pressable
                                style={styles.saveButton}
                                onPress={editingMode ? handleEditMode : handleAddMode}
                            >
                                <Text style={styles.saveButtonText}>
                                    {editingMode ? 'Save Changes' : 'Create Mode'}
                                </Text>
                            </Pressable>
                        </ScrollView>
                    </SafeAreaView>
                </View>
            </Modal>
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
    title: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    addButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#9966FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    addButtonText: {
        fontSize: 28,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        padding: 16,
        paddingBottom: 100,
    },
    activeCard: {
        backgroundColor: '#9966FF',
        borderRadius: 16,
        padding: 20,
        marginBottom: 24,
    },
    activeLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.8)',
        marginBottom: 8,
    },
    activeModeRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    activeModeIcon: {
        fontSize: 32,
        marginRight: 12,
    },
    activeModeName: {
        fontSize: 24,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    sectionHeader: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 12,
        marginTop: 8,
    },
    modeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    modeCardSelected: {
        borderColor: '#9966FF',
        backgroundColor: '#F5F0FF',
    },
    modeIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#F0EBE3',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    modeIcon: {
        fontSize: 24,
    },
    modeInfo: {
        flex: 1,
    },
    modeName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1A1A1A',
        marginBottom: 4,
    },
    modeDescription: {
        fontSize: 13,
        color: '#666666',
        lineHeight: 18,
    },
    checkmark: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#9966FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkmarkText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },
    deleteButton: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#FFE5E5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    deleteButtonText: {
        color: '#FF4444',
        fontSize: 20,
        fontWeight: '600',
    },
    addModeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F0EBE3',
        borderRadius: 16,
        padding: 20,
        marginTop: 12,
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: '#D9D4CC',
    },
    addModeIcon: {
        fontSize: 24,
        color: '#9966FF',
        marginRight: 8,
    },
    addModeText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#9966FF',
    },
    helpText: {
        fontSize: 13,
        color: '#999999',
        textAlign: 'center',
        marginTop: 16,
    },
    // Modal styles
    modalContainer: {
        flex: 1,
        backgroundColor: '#FAF8F5',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E0E0E0',
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    closeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#F0EBE3',
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeButtonText: {
        fontSize: 20,
        color: '#1A1A1A',
    },
    modalContent: {
        flex: 1,
        padding: 24,
    },
    inputLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1A1A1A',
        marginBottom: 8,
        marginTop: 16,
    },
    inputHint: {
        fontSize: 13,
        color: '#666666',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        color: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    iconInput: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        fontSize: 32,
        color: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#E0E0E0',
        width: 80,
        textAlign: 'center',
    },
    promptInput: {
        minHeight: 150,
        textAlignVertical: 'top',
    },
    saveButton: {
        backgroundColor: '#9966FF',
        borderRadius: 100,
        paddingVertical: 18,
        alignItems: 'center',
        marginTop: 32,
    },
    saveButtonText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#FFFFFF',
    },
});
