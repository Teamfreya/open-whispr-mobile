import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    Dimensions,
    Linking,
    TextInput,
    Alert,
    Platform,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Feather } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { signInWithApple } from '../utils/api';
import { LANGUAGES, Language } from '../types';
import { SharedDefaults } from '../utils/SharedDefaults';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const PURPLE = '#6C5CE7';

interface OnboardingScreenProps {
    onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
    const [step, setStep] = useState(0);
    const { updateSettings } = useApp();
    const [micPermission, setMicPermission] = useState<'undetermined' | 'granted' | 'denied'>('undetermined');
    const [referralCode, setReferralCode] = useState('');
    const [selectedLanguage, setSelectedLanguage] = useState<Language>('en');

    // Note: Onboarding is now completed when user taps "Go to Settings"
    // This prevents the bug where app restart would lose progress

    // Auto-request mic permission on screen 7 (after language selection)
    useEffect(() => {
        if (step === 6) {
            requestMicPermission();
        }
    }, [step]);

    const requestMicPermission = async () => {
        try {
            const { status } = await Audio.requestPermissionsAsync();
            setMicPermission(status === 'granted' ? 'granted' : 'denied');
        } catch {
            setMicPermission('denied');
        }
    };

    const completeOnboarding = async () => {
        // Write to SharedDefaults FIRST as a resilient backup
        // This survives iOS memory pressure that can clear AsyncStorage
        console.log('🔐 Saving onboarding completion to SharedDefaults backup');
        await SharedDefaults.setValue('aivoOnboardingCompleted', true);

        await updateSettings({
            hasCompletedOnboarding: true,
        });
        onComplete();
    };

    const handleNext = () => {
        if (step < 7) {
            setStep(step + 1);
        }
    };

    const handleLanguageSelect = async (lang: Language) => {
        setSelectedLanguage(lang);
    };

    const handleLanguageContinue = async () => {
        // Save the selected language
        await updateSettings({
            primaryLanguage: selectedLanguage,
            selectedLanguages: [selectedLanguage],
        });
        await SharedDefaults.setValue('aivoPrimaryLanguage', selectedLanguage);
        await SharedDefaults.setValue('aivoSelectedLanguages', JSON.stringify([selectedLanguage]));
        handleNext();
    };

    const [isSigningIn, setIsSigningIn] = useState(false);

    const handleSignInApple = async () => {
        if (isSigningIn) return;
        setIsSigningIn(true);

        try {
            const credential = await AppleAuthentication.signInAsync({
                requestedScopes: [
                    AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
                    AppleAuthentication.AppleAuthenticationScope.EMAIL,
                ],
            });

            if (credential.identityToken) {
                await signInWithApple({
                    identityToken: credential.identityToken,
                    fullName: credential.fullName,
                    email: credential.email,
                    referralCode: referralCode.trim() || undefined,
                });
                handleNext();
            }
        } catch (e: any) {
            if (e.code !== 'ERR_REQUEST_CANCELED') {
                Alert.alert('Sign In Failed', 'Could not sign in with Apple. Please try again.');
                console.error('Apple Sign In error:', e);
            }
        } finally {
            setIsSigningIn(false);
        }
    };

    const handleSkipSignIn = () => {
        handleNext();
    };

    const handleBack = () => {
        if (step > 0) {
            setStep(step - 1);
        }
    };

    const openSettings = async () => {
        // Save completion state BEFORE opening Settings
        // This prevents the bug where the app restarts and loses progress
        await completeOnboarding();
        Linking.openURL('app-settings:');
    };

    // ─── Screen 1: Brand Splash ───
    if (step === 0) {
        return (
            <View style={[styles.screen, styles.screenWhite]}>
                {/* Abstract decorative shapes */}
                <View style={styles.decorContainer}>
                    {/* Large swooping curve top-right */}
                    <View style={[styles.decorLine, {
                        width: SCREEN_WIDTH * 1.2,
                        height: SCREEN_WIDTH * 1.2,
                        borderRadius: SCREEN_WIDTH * 0.6,
                        borderWidth: 2.5,
                        borderColor: PURPLE,
                        top: -SCREEN_WIDTH * 0.4,
                        right: -SCREEN_WIDTH * 0.5,
                    }]} />
                    {/* Loop left side */}
                    <View style={[styles.decorLine, {
                        width: SCREEN_WIDTH * 0.45,
                        height: SCREEN_WIDTH * 0.45,
                        borderRadius: SCREEN_WIDTH * 0.225,
                        borderWidth: 2.5,
                        borderColor: PURPLE,
                        top: SCREEN_HEIGHT * 0.15,
                        left: -SCREEN_WIDTH * 0.15,
                    }]} />
                    {/* Oval center-left */}
                    <View style={[styles.decorLine, {
                        width: SCREEN_WIDTH * 0.5,
                        height: SCREEN_WIDTH * 0.8,
                        borderRadius: SCREEN_WIDTH * 0.25,
                        borderWidth: 2.5,
                        borderColor: PURPLE,
                        top: SCREEN_HEIGHT * 0.2,
                        left: SCREEN_WIDTH * 0.2,
                    }]} />
                    {/* Large circle bottom-left */}
                    <View style={[styles.decorLine, {
                        width: SCREEN_WIDTH * 0.5,
                        height: SCREEN_WIDTH * 0.5,
                        borderRadius: SCREEN_WIDTH * 0.25,
                        borderWidth: 2.5,
                        borderColor: PURPLE,
                        bottom: SCREEN_HEIGHT * 0.18,
                        left: -SCREEN_WIDTH * 0.05,
                    }]} />
                    {/* Large oval bottom-right */}
                    <View style={[styles.decorLine, {
                        width: SCREEN_WIDTH * 0.55,
                        height: SCREEN_WIDTH * 0.75,
                        borderRadius: SCREEN_WIDTH * 0.275,
                        borderWidth: 2.5,
                        borderColor: PURPLE,
                        bottom: SCREEN_HEIGHT * 0.1,
                        right: -SCREEN_WIDTH * 0.05,
                    }]} />
                    {/* Flowing line across top */}
                    <View style={[styles.decorLine, {
                        width: SCREEN_WIDTH * 2,
                        height: SCREEN_WIDTH * 2,
                        borderRadius: SCREEN_WIDTH,
                        borderWidth: 2.5,
                        borderColor: PURPLE,
                        top: -SCREEN_WIDTH * 1.55,
                        left: -SCREEN_WIDTH * 0.3,
                    }]} />
                </View>

                {/* Logo */}
                <View style={styles.logoContainer}>
                    <View style={styles.logoBadge}>
                        <Text style={styles.logoBadgeText}>Aivo</Text>
                    </View>
                </View>

                {/* Bottom section */}
                <SafeAreaView style={styles.bottomSection} edges={['bottom']}>
                    <PageDots count={3} active={0} />
                    <Pressable style={styles.primaryButton} onPress={handleNext}>
                        <Text style={styles.primaryButtonText}>Next    {'>'}</Text>
                    </Pressable>
                </SafeAreaView>
            </View>
        );
    }

    // ─── Screen 2: Value Prop (Nordic Languages) ───
    if (step === 1) {
        return (
            <View style={[styles.screen, styles.screenWhite]}>
                <SafeAreaView style={styles.safeArea} edges={['top']}>
                    <Text style={styles.topLabel}>Aivo keyboard</Text>
                </SafeAreaView>

                <View style={styles.centerContent}>
                    <Text style={styles.statNumber}>6 languages</Text>
                    <Text style={styles.statSubtitle}>Nordic + English, one keyboard</Text>
                </View>

                <SafeAreaView style={styles.bottomSection} edges={['bottom']}>
                    <PageDots count={3} active={1} />
                    <Pressable style={styles.primaryButton} onPress={handleNext}>
                        <Text style={styles.primaryButtonText}>Next    {'>'}</Text>
                    </Pressable>
                </SafeAreaView>
            </View>
        );
    }

    // ─── Screen 3: Tagline ───
    if (step === 2) {
        return (
            <View style={[styles.screen, styles.screenWhite]}>
                <View style={styles.centerContent}>
                    <Text style={styles.taglineText}>
                        Your voice, in{'\n'}every{' '}
                        <Text style={styles.taglinePurple}>Nordic</Text>
                        {'\n'}language
                    </Text>
                </View>

                <SafeAreaView style={styles.bottomSection} edges={['bottom']}>
                    <PageDots count={3} active={2} />
                    <Pressable style={styles.primaryButton} onPress={handleNext}>
                        <Text style={styles.primaryButtonText}>Get started</Text>
                    </Pressable>
                </SafeAreaView>
            </View>
        );
    }

    // ─── Screen 4: Login / Sign Up ───
    if (step === 3) {
        return (
            <View style={[styles.screen, styles.screenWarm]}>
                <SafeAreaView style={styles.safeArea} edges={['top']} />

                {/* Top section with logo */}
                <View style={styles.loginTopSection}>
                    <Text style={styles.loginLogo}>Aivo</Text>
                    <Text style={styles.loginTagline}>Voice dictation made simple</Text>
                </View>

                {/* Bottom section with sign in */}
                <View style={styles.loginBottomSection}>
                    <Text style={styles.loginHeading}>Get Started</Text>
                    <Text style={styles.loginSubheading}>Sign in to continue</Text>

                    {/* Referral Code */}
                    <View style={styles.referralContainer}>
                        <Text style={styles.referralLabel}>Referral Code (Optional)</Text>
                        <TextInput
                            style={styles.referralInput}
                            placeholder="Enter referral code"
                            placeholderTextColor="#BBBBBB"
                            value={referralCode}
                            onChangeText={setReferralCode}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>

                    <SafeAreaView edges={['bottom']} style={styles.loginButtonsContainer}>
                        {/* Sign in with Apple */}
                        {Platform.OS === 'ios' ? (
                            <AppleAuthentication.AppleAuthenticationButton
                                buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                                buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                                cornerRadius={16}
                                style={styles.appleAuthButton}
                                onPress={handleSignInApple}
                            />
                        ) : (
                            <Pressable style={styles.appleButton} onPress={handleSignInApple}>
                                <Text style={styles.appleButtonText}>Sign in with Apple</Text>
                            </Pressable>
                        )}

                        {/* Skip for now */}
                        <Pressable style={styles.skipButton} onPress={handleSkipSignIn}>
                            <Text style={styles.skipButtonText}>Skip for now</Text>
                        </Pressable>
                    </SafeAreaView>
                </View>
            </View>
        );
    }

    // ─── Screen 5: Language Selection ───
    if (step === 4) {
        return (
            <View style={[styles.screen, styles.screenWarm]}>
                <SafeAreaView style={styles.safeArea} edges={['top']}>
                    <Pressable style={styles.backButton} onPress={handleBack}>
                        <Text style={styles.backButtonIcon}>{'<'}</Text>
                        <Text style={styles.backButtonLabel}>Back</Text>
                    </Pressable>
                </SafeAreaView>

                <View style={styles.languageContent}>
                    <Text style={styles.languageTitle}>Choose your</Text>
                    <Text style={[styles.languageTitle, styles.setupTitlePurple]}>language</Text>
                    <Text style={styles.languageSubtitle}>
                        You can add more languages later in Settings
                    </Text>

                    <ScrollView
                        style={styles.languageList}
                        contentContainerStyle={styles.languageListContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {Object.values(LANGUAGES).map((lang) => (
                            <Pressable
                                key={lang.code}
                                style={[
                                    styles.languageOption,
                                    selectedLanguage === lang.code && styles.languageOptionSelected,
                                ]}
                                onPress={() => handleLanguageSelect(lang.code)}
                            >
                                <Text style={styles.languageFlag}>{lang.flag}</Text>
                                <Text style={styles.languageName}>{lang.nativeName}</Text>
                                {selectedLanguage === lang.code && (
                                    <View style={styles.languageCheck}>
                                        <Feather name="check" size={16} color="#FFF" />
                                    </View>
                                )}
                            </Pressable>
                        ))}
                    </ScrollView>
                </View>

                <SafeAreaView style={styles.bottomSection} edges={['bottom']}>
                    <Pressable style={styles.primaryButton} onPress={handleLanguageContinue}>
                        <Text style={styles.primaryButtonText}>Continue</Text>
                    </Pressable>
                </SafeAreaView>
            </View>
        );
    }

    // ─── Screen 6: Setup Intro ───
    if (step === 5) {
        return (
            <View style={[styles.screen, styles.screenWarm]}>
                <SafeAreaView style={styles.safeArea} edges={['top']}>
                    <Pressable style={styles.backButton} onPress={handleBack}>
                        <Text style={styles.backButtonIcon}>{'<'}</Text>
                        <Text style={styles.backButtonLabel}>Back</Text>
                    </Pressable>
                </SafeAreaView>

                <View style={styles.centerContent}>
                    <Text style={styles.setupTitle}>
                        Let's{' '}
                        <Text style={styles.setupTitlePurple}>set up</Text>
                    </Text>
                    <Text style={[styles.setupTitle, styles.setupTitlePurple]}>Aivo</Text>
                    <Text style={styles.setupSubtitle}>This only takes a moment</Text>
                </View>

                <SafeAreaView style={styles.bottomSection} edges={['bottom']}>
                    <Pressable style={styles.primaryButton} onPress={handleNext}>
                        <Text style={styles.primaryButtonText}>Set up</Text>
                    </Pressable>
                </SafeAreaView>
            </View>
        );
    }

    // ─── Screen 7: Mic Permission ───
    if (step === 6) {
        return (
            <View style={[styles.screen, styles.screenWarm]}>
                <SafeAreaView style={styles.safeArea} edges={['top']}>
                    <Pressable style={styles.backButton} onPress={handleBack}>
                        <Text style={styles.backButtonIcon}>{'<'}</Text>
                        <Text style={styles.backButtonLabel}>Back</Text>
                    </Pressable>
                </SafeAreaView>

                <View style={styles.centerContent}>
                    <Text style={styles.permissionTitle}>
                        To use Aivo,{'\n'}allow mic{'\n'}
                        <Text style={styles.setupTitlePurple}>permissions</Text>
                    </Text>
                </View>

                <SafeAreaView style={styles.bottomSection} edges={['bottom']}>
                    <Pressable
                        style={styles.primaryButton}
                        onPress={() => {
                            if (micPermission === 'undetermined') {
                                requestMicPermission();
                            } else {
                                handleNext();
                            }
                        }}
                    >
                        <Text style={styles.primaryButtonText}>
                            {micPermission === 'undetermined' ? 'Allow microphone' : 'Continue'}
                        </Text>
                    </Pressable>
                </SafeAreaView>
            </View>
        );
    }

    // ─── Screen 8: Keyboard Setup Instructions ───
    return (
        <View style={[styles.screen, styles.screenWarm]}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                <Pressable style={styles.backButton} onPress={handleBack}>
                    <Text style={styles.backButtonIcon}>{'<'}</Text>
                    <Text style={styles.backButtonLabel}>Back</Text>
                </Pressable>
            </SafeAreaView>

            <View style={styles.setupContent}>
                <Text style={styles.setupHeading}>Set up your</Text>
                <Text style={[styles.setupHeading, styles.setupTitlePurple]}>Aivo Keyboard</Text>
                <Text style={styles.setupHint}>Follow these steps in Settings</Text>

                {/* Step cards */}
                <View style={styles.stepsContainer}>
                    <View style={styles.stepCard}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumberText}>1</Text>
                        </View>
                        <View style={styles.stepTextContainer}>
                            <Text style={styles.stepTitle}>Go to Settings</Text>
                            <Text style={styles.stepDesc}>Navigate to General {'>'} Keyboards</Text>
                        </View>
                    </View>

                    <View style={styles.stepCard}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumberText}>2</Text>
                        </View>
                        <View style={styles.stepTextContainer}>
                            <Text style={styles.stepTitle}>Tap "Keyboards"</Text>
                            <Text style={styles.stepDesc}>Then tap "Add New Keyboard"</Text>
                        </View>
                    </View>

                    <View style={styles.stepCard}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumberText}>3</Text>
                        </View>
                        <View style={styles.stepTextContainer}>
                            <Text style={styles.stepTitle}>Enable Aivo Keyboard</Text>
                            <Text style={styles.stepDesc}>
                                {'\u2022'} Toggle on "Aivo Keyboard"{'\n'}
                                {'\u2022'} Allow "Full Keyboard Access"{'\n'}
                                {'   '}when prompted
                            </Text>
                        </View>
                    </View>
                </View>
            </View>

            <SafeAreaView style={styles.bottomSection} edges={['bottom']}>
                <Pressable style={styles.primaryButton} onPress={openSettings}>
                    <Text style={styles.primaryButtonText}>Go to Settings</Text>
                </Pressable>
            </SafeAreaView>
        </View>
    );
}

// ─── Page Dots Component ───
function PageDots({ count, active }: { count: number; active: number }) {
    return (
        <View style={dotStyles.container}>
            {Array.from({ length: count }).map((_, i) => (
                <View
                    key={i}
                    style={[
                        dotStyles.dot,
                        i === active && dotStyles.dotActive,
                    ]}
                />
            ))}
        </View>
    );
}

const dotStyles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 20,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#D0D0D0',
    },
    dotActive: {
        width: 28,
        borderRadius: 4,
        backgroundColor: '#2A2A2A',
    },
});

// ─── Styles ───
const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    screenWhite: {
        backgroundColor: '#FFFFFF',
    },
    screenWarm: {
        backgroundColor: '#FAF9F6',
    },
    safeArea: {
        zIndex: 10,
    },

    // Decorative shapes (Screen 1)
    decorContainer: {
        ...StyleSheet.absoluteFillObject,
        overflow: 'hidden',
    },
    decorLine: {
        position: 'absolute',
        backgroundColor: 'transparent',
    },

    // Logo (Screen 1)
    logoContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
    },
    logoBadge: {
        backgroundColor: PURPLE,
        borderRadius: 16,
        paddingHorizontal: 28,
        paddingVertical: 14,
    },
    logoBadgeText: {
        fontSize: 42,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: 1,
    },

    // Top label
    topLabel: {
        fontSize: 16,
        fontWeight: '400',
        color: '#999999',
        textAlign: 'center',
        marginTop: 16,
    },

    // Centered content
    centerContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
    },

    // Screen 2 - Stats
    statNumber: {
        fontSize: 64,
        fontWeight: '300',
        color: '#1A1A1A',
        textAlign: 'center',
        letterSpacing: -1,
    },
    statSubtitle: {
        fontSize: 18,
        fontWeight: '400',
        color: '#999999',
        textAlign: 'center',
        marginTop: 12,
    },

    // Screen 3 - Tagline
    taglineText: {
        fontSize: 46,
        fontWeight: '300',
        color: '#1A1A1A',
        textAlign: 'center',
        lineHeight: 58,
        letterSpacing: -0.5,
    },
    taglinePurple: {
        color: PURPLE,
    },

    // Screen 4 - Setup intro
    setupTitle: {
        fontSize: 48,
        fontWeight: '300',
        color: '#1A1A1A',
        textAlign: 'center',
        lineHeight: 58,
    },
    setupTitlePurple: {
        color: PURPLE,
        fontWeight: '700',
    },
    setupSubtitle: {
        fontSize: 18,
        fontWeight: '400',
        color: '#999999',
        textAlign: 'center',
        marginTop: 16,
    },

    // Screen 5 - Permission
    permissionTitle: {
        fontSize: 44,
        fontWeight: '300',
        color: '#1A1A1A',
        textAlign: 'center',
        lineHeight: 56,
    },

    // Screen 6 - Keyboard setup
    setupContent: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 20,
    },
    setupHeading: {
        fontSize: 36,
        fontWeight: '300',
        color: '#1A1A1A',
        textAlign: 'center',
        lineHeight: 44,
    },
    setupHint: {
        fontSize: 16,
        fontWeight: '400',
        color: '#999999',
        textAlign: 'center',
        marginTop: 12,
        marginBottom: 32,
    },
    stepsContainer: {
        gap: 16,
    },
    stepCard: {
        backgroundColor: '#F0EDE8',
        borderRadius: 16,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 16,
    },
    stepNumber: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: PURPLE,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepNumberText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    stepTextContainer: {
        flex: 1,
    },
    stepTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 4,
    },
    stepDesc: {
        fontSize: 15,
        fontWeight: '400',
        color: '#888888',
        lineHeight: 22,
    },

    // Back button
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 12,
        gap: 6,
    },
    backButtonIcon: {
        fontSize: 20,
        fontWeight: '300',
        color: PURPLE,
    },
    backButtonLabel: {
        fontSize: 17,
        fontWeight: '500',
        color: PURPLE,
    },

    // Bottom section
    bottomSection: {
        paddingHorizontal: 24,
        paddingBottom: 12,
    },

    // Login screen (Screen 4)
    loginTopSection: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 40,
    },
    loginLogo: {
        fontSize: 48,
        fontWeight: '800',
        color: PURPLE,
        letterSpacing: 1,
    },
    loginTagline: {
        fontSize: 17,
        fontWeight: '400',
        color: '#999999',
        marginTop: 16,
    },
    loginBottomSection: {
        paddingHorizontal: 24,
        paddingBottom: 8,
    },
    loginHeading: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1A1A1A',
        textAlign: 'center',
        marginBottom: 8,
    },
    loginSubheading: {
        fontSize: 16,
        fontWeight: '400',
        color: '#999999',
        textAlign: 'center',
        marginBottom: 24,
    },
    referralContainer: {
        marginBottom: 20,
    },
    referralLabel: {
        fontSize: 14,
        fontWeight: '400',
        color: '#999999',
        marginBottom: 8,
    },
    referralInput: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: '#1A1A1A',
    },
    loginButtonsContainer: {
        gap: 12,
    },
    appleAuthButton: {
        height: 56,
        width: '100%',
    },
    appleButton: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        paddingVertical: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    appleButtonText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    skipButton: {
        paddingVertical: 14,
        alignItems: 'center',
    },
    skipButtonText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#999999',
    },

    // Primary button
    primaryButton: {
        backgroundColor: PURPLE,
        borderRadius: 16,
        paddingVertical: 18,
        alignItems: 'center',
        shadowColor: PURPLE,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    primaryButtonText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#FFFFFF',
    },

    // Language selection screen (Screen 5)
    languageContent: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 20,
    },
    languageTitle: {
        fontSize: 36,
        fontWeight: '300',
        color: '#1A1A1A',
        textAlign: 'center',
        lineHeight: 44,
    },
    languageSubtitle: {
        fontSize: 16,
        fontWeight: '400',
        color: '#999999',
        textAlign: 'center',
        marginTop: 12,
        marginBottom: 24,
    },
    languageList: {
        flex: 1,
    },
    languageListContent: {
        gap: 12,
        paddingBottom: 20,
    },
    languageOption: {
        backgroundColor: '#F0EDE8',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    languageOptionSelected: {
        backgroundColor: '#E8E4F8',
        borderWidth: 2,
        borderColor: PURPLE,
    },
    languageFlag: {
        fontSize: 28,
    },
    languageName: {
        flex: 1,
        fontSize: 17,
        fontWeight: '500',
        color: '#1A1A1A',
    },
    languageCheck: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: PURPLE,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
