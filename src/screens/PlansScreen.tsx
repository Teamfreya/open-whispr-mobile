import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Alert,
    Linking,
    ActivityIndicator,
    useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { PurchasesOffering } from 'react-native-purchases';
import { useApp } from '../context/AppContext';
import {
    getOfferings,
    purchaseProPlan,
    restorePurchases,
} from '../utils/subscription';

const PURPLE = '#9966FF';

// Legal URLs
const PRIVACY_POLICY_URL = 'https://aivolabs.eu/privacy';
const TERMS_OF_USE_URL = 'https://aivolabs.eu/terms';

const PRO_FEATURES = [
    'Everything in Basic',
    'Unlimited words per week on iOS',
    'Custom voice modes',
    'Prioritized feature requests',
    'Early access to new features',
];

const BASIC_FEATURES = [
    '1,000 words per week on iOS',
    'Lightning-fast voice-typing',
    'Support for 6 languages',
    'Basic voice cleanup',
    'Add words to dictionary',
];

export default function PlansScreen() {
    const navigation = useNavigation<any>();
    const { subscription, setSubscriptionStatus, refreshQuota } = useApp();
    const [offering, setOffering] = useState<PurchasesOffering | null>(null);
    const [loading, setLoading] = useState(true);
    const [purchasing, setPurchasing] = useState(false);
    const [restoring, setRestoring] = useState(false);

    // Get window dimensions for responsive layout (iPad support)
    const { width: windowWidth } = useWindowDimensions();
    const isTablet = windowWidth >= 768;
    const contentMaxWidth = isTablet ? 500 : undefined;

    useEffect(() => {
        loadOfferings();
    }, []);

    const loadOfferings = async () => {
        try {
            const currentOffering = await getOfferings();
            setOffering(currentOffering);
        } catch (err) {
            console.error('Failed to load offerings:', err);
        } finally {
            setLoading(false);
        }
    };

    const getPriceString = (): string => {
        const pkg = offering?.monthly || offering?.availablePackages[0];
        if (pkg) {
            return `${pkg.product.priceString}/month`;
        }
        return '79 kr/month';
    };

    const getTrialString = (): string | null => {
        const pkg = offering?.monthly || offering?.availablePackages[0];
        if (pkg?.product.introPrice) {
            const intro = pkg.product.introPrice;
            if (intro.price === 0) {
                return `${intro.periodNumberOfUnits}-day free trial`;
            }
        }
        return '7-day free trial';
    };

    const handleSubscribe = async () => {
        setPurchasing(true);
        try {
            const pkg = offering?.monthly || offering?.availablePackages[0];
            const status = await purchaseProPlan(pkg || undefined);

            // Use the status returned directly from purchase (more reliable than re-querying)
            if (status.isPro) {
                await setSubscriptionStatus(status);
                await refreshQuota(); // Refresh quota to show unlimited

                // Navigate back FIRST so Home is active when state updates
                navigation.goBack();

                // Show success alert after navigation
                setTimeout(() => {
                    Alert.alert(
                        'Welcome to Aivo Pro!',
                        'You now have unlimited voice-to-text.'
                    );
                }, 300);
            }
        } catch (err: any) {
            if (!err.userCancelled) {
                Alert.alert('Purchase failed', err.message || 'Please try again.');
            }
        } finally {
            setPurchasing(false);
        }
    };

    const handleRestore = async () => {
        setRestoring(true);
        try {
            const status = await restorePurchases();

            // Use the status returned directly from restore
            await setSubscriptionStatus(status);
            await refreshQuota();

            if (status.isPro) {
                // Navigate back FIRST so Home is active when state updates
                navigation.goBack();

                // Show success alert after navigation
                setTimeout(() => {
                    Alert.alert(
                        'Restored!',
                        'Your Pro subscription has been restored.'
                    );
                }, 300);
            } else {
                Alert.alert('No subscription found', 'We could not find an active subscription to restore.');
            }
        } catch (err: any) {
            Alert.alert('Restore failed', err.message || 'Please try again.');
        } finally {
            setRestoring(false);
        }
    };

    const handleCancel = () => {
        Alert.alert(
            'Cancel subscription',
            'You\'ll keep access until the end of your billing period. You\'ll be redirected to manage your subscriptions.',
            [
                { text: 'Keep Pro', style: 'cancel' },
                {
                    text: 'Manage Subscription', style: 'destructive', onPress: () => {
                        Linking.openURL('https://apps.apple.com/account/subscriptions');
                    }
                },
            ]
        );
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
                    <Text style={styles.headerTitle}>Plans</Text>
                    <View style={styles.headerSpacer} />
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color={PURPLE} style={{ marginTop: 60 }} />
                ) : (
                    <ScrollView
                        style={styles.content}
                        contentContainerStyle={[
                            styles.contentContainer,
                            isTablet && styles.contentContainerTablet,
                        ]}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Aivo Pro Card */}
                        <View style={[styles.planCard, styles.proCard]}>
                            <View style={styles.planHeader}>
                                <View>
                                    <Text style={styles.planName}>Aivo Pro</Text>
                                    {subscription.isPro && (
                                        <Text style={styles.currentPlanLabel}>Current Plan</Text>
                                    )}
                                </View>
                                <Text style={styles.planPrice}>{getPriceString()}</Text>
                            </View>

                            {PRO_FEATURES.map((feature, index) => (
                                <View key={index} style={styles.featureRow}>
                                    <Feather name="check" size={16} color={PURPLE} />
                                    <Text style={styles.featureText}>{feature}</Text>
                                </View>
                            ))}

                            {subscription.isPro ? (
                                <View style={styles.proActions}>
                                    {subscription.isTrialActive && subscription.expiresAt && (
                                        <Text style={styles.trialInfo}>
                                            Trial ends {new Date(subscription.expiresAt).toLocaleDateString()}
                                        </Text>
                                    )}
                                    <Pressable style={styles.cancelButton} onPress={handleCancel}>
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </Pressable>
                                </View>
                            ) : (
                                <Pressable
                                    style={[styles.subscribeButton, purchasing && styles.subscribeButtonDisabled]}
                                    onPress={handleSubscribe}
                                    disabled={purchasing}
                                >
                                    {purchasing ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <Text style={styles.subscribeButtonText}>
                                            {getTrialString() ? 'Start Free Trial' : 'Subscribe'}
                                        </Text>
                                    )}
                                </Pressable>
                            )}

                            {!subscription.isPro && getTrialString() && (
                                <Text style={styles.trialNote}>
                                    {getTrialString()}, then {getPriceString()}
                                </Text>
                            )}
                        </View>

                        {/* Aivo Basic Card */}
                        <View style={styles.planCard}>
                            <View style={styles.planHeader}>
                                <View>
                                    <Text style={styles.planName}>Aivo Basic</Text>
                                    {!subscription.isPro && (
                                        <Text style={styles.currentPlanLabel}>Current Plan</Text>
                                    )}
                                </View>
                                <Text style={styles.planPrice}>Free</Text>
                            </View>

                            {BASIC_FEATURES.map((feature, index) => (
                                <View key={index} style={styles.featureRow}>
                                    <Feather name="check" size={16} color={PURPLE} />
                                    <Text style={styles.featureText}>{feature}</Text>
                                </View>
                            ))}
                        </View>

                        {/* Restore purchases */}
                        <Pressable style={styles.restoreButton} onPress={handleRestore} disabled={restoring}>
                            <Text style={styles.restoreText}>
                                {restoring ? 'Restoring...' : 'Restore Purchases'}
                            </Text>
                        </Pressable>

                        <Text style={styles.disclaimer}>
                            Cancel anytime. Subscription renews automatically unless cancelled at least 24 hours before the end of the current period.
                        </Text>

                        {/* Legal links - Required by App Store */}
                        <View style={styles.legalLinks}>
                            <Pressable onPress={() => Linking.openURL(TERMS_OF_USE_URL)}>
                                <Text style={styles.legalLink}>Terms of Use</Text>
                            </Pressable>
                            <Text style={styles.legalSeparator}>•</Text>
                            <Pressable onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
                                <Text style={styles.legalLink}>Privacy Policy</Text>
                            </Pressable>
                        </View>

                        <View style={{ height: 40 }} />
                    </ScrollView>
                )}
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
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E8E8E8',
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
        paddingTop: 16,
    },
    contentContainerTablet: {
        alignItems: 'center',
    },
    planCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#E8E8E8',
        padding: 20,
        marginBottom: 16,
        width: '100%',
        maxWidth: 500, // Prevents cards from stretching too wide on iPad
    },
    proCard: {
        borderColor: PURPLE,
    },
    planHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 18,
    },
    planName: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1A1A1A',
    },
    currentPlanLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666666',
        marginTop: 2,
    },
    planPrice: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666666',
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 12,
        gap: 10,
    },
    featureText: {
        fontSize: 15,
        color: '#333333',
        flex: 1,
        lineHeight: 21,
    },
    proActions: {
        alignItems: 'center',
        marginTop: 8,
    },
    trialInfo: {
        fontSize: 13,
        color: PURPLE,
        fontWeight: '600',
        marginBottom: 12,
    },
    cancelButton: {
        backgroundColor: '#F0EEEB',
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 24,
    },
    cancelButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1A1A1A',
    },
    subscribeButton: {
        backgroundColor: PURPLE,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 12,
    },
    subscribeButtonDisabled: {
        opacity: 0.6,
    },
    subscribeButtonText: {
        fontSize: 17,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    trialNote: {
        fontSize: 13,
        color: '#888888',
        textAlign: 'center',
        marginTop: 8,
    },
    restoreButton: {
        alignItems: 'center',
        paddingVertical: 14,
        width: '100%',
        maxWidth: 500,
    },
    restoreText: {
        fontSize: 15,
        fontWeight: '500',
        color: PURPLE,
    },
    disclaimer: {
        fontSize: 12,
        color: '#888888',
        textAlign: 'center',
        marginTop: 4,
        lineHeight: 18,
        paddingHorizontal: 16,
        maxWidth: 500,
    },
    legalLinks: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 16,
        gap: 8,
    },
    legalLink: {
        fontSize: 13,
        color: PURPLE,
        fontWeight: '500',
    },
    legalSeparator: {
        fontSize: 13,
        color: '#CCCCCC',
    },
});
