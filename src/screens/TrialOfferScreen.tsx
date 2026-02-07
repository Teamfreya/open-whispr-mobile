import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ActivityIndicator,
    Alert,
    Dimensions,
    Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { PurchasesOffering } from 'react-native-purchases';
import { useApp } from '../context/AppContext';
import {
    getOfferings,
    purchaseProPlan,
    restorePurchases,
} from '../utils/subscription';

const PURPLE = '#9966FF';
const { width } = Dimensions.get('window');

interface TrialOfferScreenProps {
    onContinue: () => void;
}

export default function TrialOfferScreen({ onContinue }: TrialOfferScreenProps) {
    const { refreshSubscription } = useApp();
    const [offering, setOffering] = useState<PurchasesOffering | null>(null);
    const [loading, setLoading] = useState(true);
    const [purchasing, setPurchasing] = useState(false);
    const [showExitModal, setShowExitModal] = useState(false);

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
            return pkg.product.priceString;
        }
        return '79 kr';
    };

    const getTrialDays = (): number => {
        const pkg = offering?.monthly || offering?.availablePackages[0];
        if (pkg?.product.introPrice && pkg.product.introPrice.price === 0) {
            return pkg.product.introPrice.periodNumberOfUnits;
        }
        return 7;
    };

    const handleStartTrial = async () => {
        setPurchasing(true);
        try {
            const pkg = offering?.monthly || offering?.availablePackages[0];
            await purchaseProPlan(pkg || undefined);
            await refreshSubscription();
            Alert.alert(
                'Welcome to Aivo Pro!',
                'Your free trial has started. Enjoy unlimited voice-to-text!',
                [{ text: 'Get Started', onPress: onContinue }]
            );
        } catch (err: any) {
            if (!err.userCancelled) {
                Alert.alert('Could not start trial', err.message || 'Please try again.');
            }
            setPurchasing(false);
        }
    };

    const handleRestore = async () => {
        setPurchasing(true);
        try {
            const status = await restorePurchases();
            await refreshSubscription();
            if (status.isPro) {
                Alert.alert('Restored!', 'Your Pro subscription has been restored.', [
                    { text: 'Continue', onPress: onContinue }
                ]);
            } else {
                Alert.alert('No subscription found', 'We could not find an active subscription.');
                setPurchasing(false);
            }
        } catch (err: any) {
            Alert.alert('Restore failed', err.message || 'Please try again.');
            setPurchasing(false);
        }
    };

    const trialDays = getTrialDays();

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
                {/* Hero Section */}
                <View style={styles.hero}>
                    <View style={styles.iconContainer}>
                        <Text style={styles.heroIcon}>🎙️</Text>
                    </View>
                    <Text style={styles.heroTitle}>Unlock Unlimited</Text>
                    <Text style={styles.heroTitle}>Voice-to-Text</Text>
                    <Text style={styles.heroSubtitle}>
                        Try Aivo Pro free for {trialDays} days
                    </Text>
                </View>

                {/* Value Props */}
                <View style={styles.valueProps}>
                    <View style={styles.valueProp}>
                        <View style={styles.valueIcon}>
                            <Feather name="infinity" size={20} color={PURPLE} />
                        </View>
                        <View style={styles.valueText}>
                            <Text style={styles.valueTitle}>Unlimited words</Text>
                            <Text style={styles.valueDesc}>No weekly limits, ever</Text>
                        </View>
                    </View>
                    <View style={styles.valueProp}>
                        <View style={styles.valueIcon}>
                            <Feather name="zap" size={20} color={PURPLE} />
                        </View>
                        <View style={styles.valueText}>
                            <Text style={styles.valueTitle}>Custom voice modes</Text>
                            <Text style={styles.valueDesc}>Professional, casual, email & more</Text>
                        </View>
                    </View>
                    <View style={styles.valueProp}>
                        <View style={styles.valueIcon}>
                            <Feather name="globe" size={20} color={PURPLE} />
                        </View>
                        <View style={styles.valueText}>
                            <Text style={styles.valueTitle}>All 6 Nordic languages</Text>
                            <Text style={styles.valueDesc}>Switch seamlessly between languages</Text>
                        </View>
                    </View>
                </View>

                {/* Social Proof */}
                <View style={styles.socialProof}>
                    <Text style={styles.socialText}>
                        Join thousands of users typing faster with their voice
                    </Text>
                </View>

                {/* CTA Section */}
                <View style={styles.ctaSection}>
                    {loading ? (
                        <ActivityIndicator size="large" color={PURPLE} />
                    ) : (
                        <>
                            {/* Primary CTA */}
                            <Pressable
                                style={[styles.trialButton, purchasing && styles.buttonDisabled]}
                                onPress={handleStartTrial}
                                disabled={purchasing}
                            >
                                {purchasing ? (
                                    <ActivityIndicator color="#FFF" />
                                ) : (
                                    <>
                                        <Text style={styles.trialButtonText}>
                                            Start My Free Trial
                                        </Text>
                                        <Text style={styles.trialButtonSubtext}>
                                            {trialDays} days free, then {getPriceString()}/month
                                        </Text>
                                    </>
                                )}
                            </Pressable>

                            {/* Trust badges */}
                            <View style={styles.trustBadges}>
                                <View style={styles.badge}>
                                    <Feather name="shield" size={14} color="#888" />
                                    <Text style={styles.badgeText}>Cancel anytime</Text>
                                </View>
                                <View style={styles.badge}>
                                    <Feather name="credit-card" size={14} color="#888" />
                                    <Text style={styles.badgeText}>No charge today</Text>
                                </View>
                            </View>

                            {/* Secondary option - deliberately less prominent */}
                            <Pressable
                                style={styles.skipButton}
                                onPress={() => setShowExitModal(true)}
                                disabled={purchasing}
                            >
                                <Text style={styles.skipText}>
                                    Maybe later
                                </Text>
                            </Pressable>

                            {/* Restore */}
                            <Pressable
                                style={styles.restoreButton}
                                onPress={handleRestore}
                                disabled={purchasing}
                            >
                                <Text style={styles.restoreText}>Restore purchase</Text>
                            </Pressable>
                        </>
                    )}
                </View>

                {/* Terms */}
                <Text style={styles.terms}>
                    After the free trial, subscription automatically renews at {getPriceString()}/month unless canceled at least 24 hours before the trial ends.
                </Text>
            </SafeAreaView>

            {/* Exit Intent Modal */}
            <Modal
                visible={showExitModal}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setShowExitModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <Pressable
                        style={styles.modalBackdrop}
                        onPress={() => setShowExitModal(false)}
                    />
                    <View style={styles.exitModal}>
                        <View style={styles.exitIconContainer}>
                            <Feather name="gift" size={32} color={PURPLE} />
                        </View>
                        <Text style={styles.exitTitle}>Wait!</Text>
                        <Text style={styles.exitSubtitle}>
                            Are you sure you want to miss out on unlimited voice-to-text?
                        </Text>

                        <View style={styles.exitValueProp}>
                            <Text style={styles.exitValueText}>
                                🎯 No commitment — cancel anytime{'\n'}
                                ⏰ Takes just 30 seconds to start{'\n'}
                                💳 You won't be charged today
                            </Text>
                        </View>

                        <Pressable
                            style={styles.exitTrialButton}
                            onPress={() => {
                                setShowExitModal(false);
                                handleStartTrial();
                            }}
                        >
                            <Text style={styles.exitTrialButtonText}>
                                Start Free Trial
                            </Text>
                        </Pressable>

                        <Pressable
                            style={styles.exitSkipButton}
                            onPress={() => {
                                setShowExitModal(false);
                                onContinue();
                            }}
                        >
                            <Text style={styles.exitSkipText}>
                                No thanks, I'll use the limited version
                            </Text>
                        </Pressable>
                    </View>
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
        paddingHorizontal: 24,
    },
    hero: {
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 32,
    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F0EBFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    heroIcon: {
        fontSize: 40,
    },
    heroTitle: {
        fontSize: 32,
        fontWeight: '800',
        color: '#1A1A1A',
        textAlign: 'center',
        lineHeight: 38,
    },
    heroSubtitle: {
        fontSize: 18,
        color: PURPLE,
        fontWeight: '600',
        marginTop: 12,
    },
    valueProps: {
        gap: 16,
        marginBottom: 24,
    },
    valueProp: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    valueIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#F0EBFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    valueText: {
        flex: 1,
    },
    valueTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    valueDesc: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
    },
    socialProof: {
        alignItems: 'center',
        marginBottom: 24,
    },
    socialText: {
        fontSize: 14,
        color: '#888',
        fontStyle: 'italic',
    },
    ctaSection: {
        alignItems: 'center',
    },
    trialButton: {
        backgroundColor: PURPLE,
        paddingVertical: 18,
        paddingHorizontal: 32,
        borderRadius: 16,
        width: '100%',
        alignItems: 'center',
        shadowColor: PURPLE,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    trialButtonText: {
        color: '#FFF',
        fontSize: 20,
        fontWeight: '700',
    },
    trialButtonSubtext: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        marginTop: 4,
    },
    trustBadges: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 24,
        marginTop: 16,
        marginBottom: 20,
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    badgeText: {
        fontSize: 13,
        color: '#888',
    },
    skipButton: {
        paddingVertical: 12,
    },
    skipText: {
        color: '#AAA',
        fontSize: 15,
    },
    restoreButton: {
        paddingVertical: 8,
    },
    restoreText: {
        color: '#888',
        fontSize: 13,
        textDecorationLine: 'underline',
    },
    terms: {
        fontSize: 11,
        color: '#AAA',
        textAlign: 'center',
        marginTop: 'auto',
        marginBottom: 16,
        lineHeight: 15,
    },
    // Exit Intent Modal
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    exitModal: {
        width: width - 48,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 28,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    exitIconContainer: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#F0EBFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    exitTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: '#1A1A1A',
        marginBottom: 8,
    },
    exitSubtitle: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 20,
    },
    exitValueProp: {
        backgroundColor: '#FAF8F5',
        borderRadius: 12,
        padding: 16,
        width: '100%',
        marginBottom: 20,
    },
    exitValueText: {
        fontSize: 15,
        color: '#1A1A1A',
        lineHeight: 28,
    },
    exitTrialButton: {
        width: '100%',
        backgroundColor: PURPLE,
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
        shadowColor: PURPLE,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    exitTrialButtonText: {
        fontSize: 17,
        fontWeight: '700',
        color: '#FFF',
    },
    exitSkipButton: {
        paddingVertical: 16,
    },
    exitSkipText: {
        fontSize: 14,
        color: '#999',
        textAlign: 'center',
    },
});
