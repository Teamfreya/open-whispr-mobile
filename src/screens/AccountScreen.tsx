import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Linking,
    Alert,
    TextInput,
    Modal,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { SharedDefaults } from '../utils/SharedDefaults';
import { useApp } from '../context/AppContext';
import { signOut, deleteAccount, getStoredUser, updateProfile, AivoUser } from '../utils/api';
import { restorePurchases } from '../utils/subscription';

export default function AccountScreen() {
    const navigation = useNavigation<any>();
    const { updateSettings, subscription, refreshSubscription } = useApp();
    const [totalWords, setTotalWords] = useState(0);
    const [avgWpm, setAvgWpm] = useState(0);
    const [user, setUser] = useState<AivoUser | null>(null);
    const [showNameModal, setShowNameModal] = useState(false);
    const [editingName, setEditingName] = useState('');
    const [isSavingName, setIsSavingName] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);

    const handleRestorePurchases = async () => {
        setIsRestoring(true);
        try {
            const status = await restorePurchases();
            await refreshSubscription();
            if (status.isPro) {
                Alert.alert('Restored!', 'Your Pro subscription has been restored.');
            } else {
                Alert.alert('No subscription found', 'We could not find an active subscription to restore.');
            }
        } catch (err: any) {
            Alert.alert('Restore failed', err.message || 'Please try again.');
        } finally {
            setIsRestoring(false);
        }
    };

    useEffect(() => {
        loadStats();
        loadUser();
    }, []);

    const loadUser = async () => {
        const storedUser = await getStoredUser();
        setUser(storedUser);
    };

    const loadStats = async () => {
        try {
            const words = await SharedDefaults.getValue('aivoTotalWords') || 0;
            const wpm = await SharedDefaults.getValue('aivoAvgWpm') || 0;
            setTotalWords(words);
            setAvgWpm(wpm);
        } catch (err) {
            console.error('Failed to load stats:', err);
        }
    };

    const formatWords = (count: number): string => {
        if (count >= 1000) {
            return `${(count / 1000).toFixed(1)}K`;
        }
        return count.toString();
    };

    const handleSignOut = () => {
        Alert.alert(
            'Sign out',
            'Are you sure you want to sign out?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Sign out', style: 'destructive', onPress: async () => {
                        await signOut();
                        await updateSettings({ hasCompletedOnboarding: false });
                    }
                },
            ]
        );
    };

    const handleDeleteAccount = () => {
        Alert.alert(
            'Delete account',
            'This will permanently delete your account and all data. This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete', style: 'destructive', onPress: async () => {
                        try {
                            await deleteAccount();
                            await updateSettings({ hasCompletedOnboarding: false });
                        } catch {
                            Alert.alert('Error', 'Failed to delete account. Please try again.');
                        }
                    }
                },
            ]
        );
    };

    const handleEditName = () => {
        setEditingName(user?.name || '');
        setShowNameModal(true);
    };

    const handleSaveName = async () => {
        const trimmed = editingName.trim();
        if (!trimmed) {
            Alert.alert('Invalid name', 'Please enter a valid display name.');
            return;
        }

        setIsSavingName(true);
        try {
            const updatedUser = await updateProfile({ name: trimmed });
            setUser(updatedUser);
            setShowNameModal(false);
        } catch (err) {
            Alert.alert('Error', 'Failed to update name. Please try again.');
        } finally {
            setIsSavingName(false);
        }
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <Pressable
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                        hitSlop={8}
                    >
                        <Text style={styles.backIcon}>{'<'}</Text>
                    </Pressable>
                    <Text style={styles.headerTitle}>Account</Text>
                    <View style={styles.headerSpacer} />
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.contentContainer}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Profile Card */}
                    <View style={styles.card}>
                        <View style={styles.profileSection}>
                            <View style={styles.avatar}>
                                <Feather name="user" size={32} color="#999" />
                            </View>
                            <Pressable
                                style={styles.nameRow}
                                onPress={handleEditName}
                                hitSlop={8}
                            >
                                <Text style={styles.userName}>
                                    {user?.name || 'Aivo User'}
                                </Text>
                                <Feather name="edit-2" size={14} color="#9966FF" />
                            </Pressable>
                            {user?.email ? (
                                <Text style={styles.userEmail}>{user.email}</Text>
                            ) : null}
                            <View style={styles.statsRow}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Feather name="trending-up" size={14} color="#666666" />
                                    <Text style={styles.statItem}>{' '}{formatWords(totalWords)} words</Text>
                                </View>
                                <Text style={styles.statDot}> &middot; </Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Feather name="award" size={14} color="#666666" />
                                    <Text style={styles.statItem}>{' '}{avgWpm} WPM</Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Subscription */}
                    <View style={styles.card}>
                        <View style={styles.sectionHeader}>
                            <Feather name="zap" size={18} color="#1A1A1A" />
                            <Text style={styles.sectionTitle}>Subscription</Text>
                        </View>
                        <View style={styles.subscriptionInfo}>
                            <Text style={styles.subscriptionPlan}>
                                {subscription.isPro ? 'Aivo Pro' : 'Aivo Basic'}
                            </Text>
                            {subscription.isPro && subscription.isTrialActive && subscription.expiresAt && (
                                <Text style={styles.subscriptionDetail}>
                                    Trial ends {new Date(subscription.expiresAt).toLocaleDateString()}
                                </Text>
                            )}
                            {subscription.isPro && !subscription.isTrialActive && subscription.expiresAt && (
                                <Text style={styles.subscriptionDetail}>
                                    {subscription.willRenew ? 'Renews' : 'Expires'} {new Date(subscription.expiresAt).toLocaleDateString()}
                                </Text>
                            )}
                            {!subscription.isPro && (
                                <Text style={styles.subscriptionDetail}>
                                    1,000 words per week
                                </Text>
                            )}
                        </View>
                        <Pressable
                            style={styles.actionButton}
                            onPress={() => navigation.navigate('Plans')}
                        >
                            <Text style={styles.actionButtonText}>
                                {subscription.isPro ? 'Manage Subscription' : 'Upgrade to Pro'}
                            </Text>
                        </Pressable>
                        <Pressable
                            style={styles.actionButton}
                            onPress={handleRestorePurchases}
                            disabled={isRestoring}
                        >
                            <Text style={styles.actionButtonText}>
                                {isRestoring ? 'Restoring...' : 'Restore Purchases'}
                            </Text>
                        </Pressable>
                    </View>

                    {/* Get in touch */}
                    <View style={styles.card}>
                        <View style={styles.sectionHeader}>
                            <Feather name="message-circle" size={18} color="#1A1A1A" />
                            <Text style={styles.sectionTitle}>Get in touch</Text>
                        </View>
                        <Pressable
                            style={styles.actionButton}
                            onPress={() => Linking.openURL('mailto:support@caroloom.com?subject=Bug Report')}
                        >
                            <Text style={styles.actionButtonText}>Report an issue</Text>
                        </Pressable>
                        <Pressable
                            style={styles.actionButton}
                            onPress={() => Linking.openURL('mailto:support@caroloom.com?subject=Feedback')}
                        >
                            <Text style={styles.actionButtonText}>Leave feedback</Text>
                        </Pressable>
                    </View>

                    {/* Data and privacy */}
                    <View style={styles.card}>
                        <View style={styles.sectionHeader}>
                            <Feather name="shield" size={18} color="#1A1A1A" />
                            <Text style={styles.sectionTitle}>Data and privacy</Text>
                        </View>
                        <Pressable
                            style={styles.actionButton}
                            onPress={() => Linking.openURL('https://aivolabs.eu/privacy')}
                        >
                            <Text style={styles.actionButtonText}>
                                View privacy policy  {'↗'}
                            </Text>
                        </Pressable>
                    </View>

                    {/* Help and documentation */}
                    <View style={styles.card}>
                        <View style={styles.sectionHeader}>
                            <Feather name="help-circle" size={18} color="#1A1A1A" />
                            <Text style={styles.sectionTitle}>Help and documentation</Text>
                        </View>
                        <Pressable
                            style={styles.actionButton}
                            onPress={() => Linking.openURL('https://aivolabs.eu/privacy')}
                        >
                            <Text style={styles.actionButtonText}>
                                View help docs  {'↗'}
                            </Text>
                        </Pressable>
                    </View>

                    {/* Sign out & Delete */}
                    <Pressable
                        style={styles.signOutButton}
                        onPress={handleSignOut}
                    >
                        <Text style={styles.signOutText}>Sign out</Text>
                    </Pressable>

                    <Pressable
                        style={styles.deleteAccountButton}
                        onPress={handleDeleteAccount}
                    >
                        <Text style={styles.deleteAccountText}>Delete account</Text>
                    </Pressable>

                    <View style={{ height: 40 }} />
                </ScrollView>
            </SafeAreaView>

            {/* Edit Name Modal */}
            <Modal
                visible={showNameModal}
                animationType="fade"
                transparent
                onRequestClose={() => setShowNameModal(false)}
            >
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <Pressable
                        style={styles.modalBackdrop}
                        onPress={() => setShowNameModal(false)}
                    />
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Edit Display Name</Text>
                        <Text style={styles.modalSubtitle}>
                            This is how you'll appear in the app
                        </Text>
                        <TextInput
                            style={styles.nameInput}
                            value={editingName}
                            onChangeText={setEditingName}
                            placeholder="Enter your name"
                            placeholderTextColor="#999"
                            autoFocus
                            autoCapitalize="words"
                            autoCorrect={false}
                            returnKeyType="done"
                            onSubmitEditing={handleSaveName}
                        />
                        <View style={styles.modalButtons}>
                            <Pressable
                                style={styles.modalCancelButton}
                                onPress={() => setShowNameModal(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                style={[
                                    styles.modalSaveButton,
                                    isSavingName && styles.modalSaveButtonDisabled,
                                ]}
                                onPress={handleSaveName}
                                disabled={isSavingName}
                            >
                                <Text style={styles.modalSaveText}>
                                    {isSavingName ? 'Saving...' : 'Save'}
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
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
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backButton: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    backIcon: {
        fontSize: 22,
        fontWeight: '300',
        color: '#1A1A1A',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1A1A1A',
    },
    headerSpacer: {
        width: 32,
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
    },
    profileSection: {
        alignItems: 'center',
    },
    avatar: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#F0F0F0',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 14,
    },
    avatarIcon: {
        fontSize: 36,
    },
    userName: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 6,
    },
    userEmail: {
        fontSize: 14,
        color: '#888888',
        marginBottom: 12,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    statItem: {
        fontSize: 14,
        color: '#666666',
    },
    statDot: {
        fontSize: 14,
        color: '#CCCCCC',
        marginHorizontal: 4,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 14,
    },
    sectionIcon: {
        fontSize: 18,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    actionButton: {
        backgroundColor: '#F0EEEB',
        borderRadius: 10,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginBottom: 10,
        alignItems: 'center',
    },
    actionButtonText: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1A1A1A',
    },
    signOutButton: {
        alignItems: 'center',
        paddingVertical: 14,
        marginBottom: 4,
    },
    signOutText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#1A1A1A',
    },
    deleteAccountButton: {
        alignItems: 'center',
        paddingVertical: 14,
    },
    subscriptionInfo: {
        marginBottom: 14,
    },
    subscriptionPlan: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 4,
    },
    subscriptionDetail: {
        fontSize: 14,
        color: '#888888',
    },
    deleteAccountText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#E53935',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 6,
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 24,
        width: '85%',
        maxWidth: 340,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 6,
        textAlign: 'center',
    },
    modalSubtitle: {
        fontSize: 14,
        color: '#888888',
        marginBottom: 20,
        textAlign: 'center',
    },
    nameInput: {
        backgroundColor: '#F5F5F5',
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
        backgroundColor: '#F0F0F0',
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
        backgroundColor: '#9966FF',
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    modalSaveButtonDisabled: {
        opacity: 0.6,
    },
    modalSaveText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
    },
});
