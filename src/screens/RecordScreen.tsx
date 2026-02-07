import React, { useEffect, useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    AppState,
    AppStateStatus,
    Animated,
    Easing,
    Pressable,
    Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import { BackgroundAudioRecorder } from '../utils/BackgroundAudioRecorder';
import { AppMinimize } from '../utils/AppMinimize';
import { SharedDefaults } from '../utils/SharedDefaults';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface RecordScreenProps {
    mode: 'start' | 'stop' | 'cancel';
    onRecordingStarted: (path: string) => void;
    onComplete: () => void;
}

export default function RecordScreen({ mode, onRecordingStarted, onComplete }: RecordScreenProps) {
    const [status, setStatus] = useState(mode === 'start' ? 'Starting...' : 'Processing...');
    const [error, setError] = useState<string | null>(null);
    const hasStartedRef = useRef(false);

    // Animation for swipe gesture
    const swipeAnim = useRef(new Animated.Value(0)).current;
    // Animation for the finger/circle opacity (fade in/out)
    const fingerOpacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Swipe gesture animation: circle moves from center-bottom to right
        const swipeLoop = Animated.loop(
            Animated.sequence([
                // Fade in the finger
                Animated.timing(fingerOpacity, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
                // Pause briefly at start position
                Animated.delay(200),
                // Swipe right
                Animated.timing(swipeAnim, {
                    toValue: 1,
                    duration: 800,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                }),
                // Fade out
                Animated.timing(fingerOpacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                }),
                // Reset position
                Animated.timing(swipeAnim, {
                    toValue: 0,
                    duration: 0,
                    useNativeDriver: true,
                }),
                // Pause before next loop
                Animated.delay(600),
            ])
        );
        swipeLoop.start();

        return () => swipeLoop.stop();
    }, []);

    useEffect(() => {
        if (mode === 'start' && !hasStartedRef.current) {
            hasStartedRef.current = true;

            const handleAppStateChange = (nextAppState: AppStateStatus) => {
                if (nextAppState === 'active' && !hasStartedRef.current) {
                    startRecording();
                }
            };

            // Start recording with small delay
            setTimeout(() => startRecording(), 300);

            const subscription = AppState.addEventListener('change', handleAppStateChange);
            return () => subscription.remove();
        }
    }, [mode]);

    const autoReturnToSourceApp = async () => {
        try {
            // Small delay to ensure recording is fully initialized
            await new Promise(resolve => setTimeout(resolve, 500));

            // Try keyboard-detected host app (best-effort)
            const returnURL = await SharedDefaults.getValue('aivoReturnURL');
            const isKnownApp = await SharedDefaults.getValue('aivoReturnToKnownApp');

            if (isKnownApp && returnURL) {
                console.log('🔙 Returning to keyboard-detected app via:', returnURL);
                const result = await AppMinimize.openURL(returnURL);
                if (result.success) {
                    console.log('🔙 Successfully returned to detected app');
                    return;
                }
                console.log('🔙 Keyboard-detected URL failed');
            }

            // No auto-return available — user will see swipe-back UI
            console.log('🔙 No return target available — showing swipe-back UI');
        } catch (err) {
            console.error('🔙 Auto-return failed:', err);
        }
    };

    const startRecording = async () => {
        try {
            console.log('🎤 Step 1: Requesting permissions');
            setStatus('Requesting permissions...');

            const { status: permissionStatus } = await Audio.requestPermissionsAsync();
            console.log('🎤 Permission result:', permissionStatus);

            if (permissionStatus !== 'granted') {
                setError('Microphone permission not granted');
                return;
            }

            console.log('🎤 Step 2: Starting native background recording');
            setStatus('Starting recording...');

            const result = await BackgroundAudioRecorder.startRecording();

            if (!result.success || !result.path) {
                console.error('🎤 Native recording failed to start');
                setError('Failed to start recording');
                return;
            }

            console.log('🎤 Recording started at:', result.path);
            onRecordingStarted(result.path);
            setStatus('Recording...');

            // Auto-return to the source app after mic is activated
            await autoReturnToSourceApp();

        } catch (err: any) {
            console.error('🎤 Recording error:', err);
            console.error('🎤 Error message:', err.message);
            setError('Failed to start recording');
        }
    };

    // Swipe gesture interpolation — moves circle from center to right
    const fingerTranslateX = swipeAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 80],
    });

    const isReady = status === 'Recording...';

    // Loading / error state
    if (error) {
        return (
            <View style={styles.container}>
                <SafeAreaView style={styles.safeArea}>
                    <Text style={styles.errorText}>{error}</Text>
                </SafeAreaView>
            </View>
        );
    }

    if (mode === 'stop') {
        return (
            <View style={styles.container}>
                <SafeAreaView style={styles.safeArea}>
                    <Text style={styles.processingText}>Processing...</Text>
                </SafeAreaView>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea}>
                {/* Close button */}
                <Pressable style={styles.closeButton} onPress={onComplete}>
                    <Text style={styles.closeIcon}>✕</Text>
                </Pressable>

                {/* Main content */}
                <View style={styles.mainContent}>
                    {/* Title */}
                    <Text style={styles.title}>
                        {isReady ? 'Swipe back to continue' : status}
                    </Text>

                    {/* Phone mockup with swipe gesture */}
                    {isReady && (
                        <View style={styles.phoneMockup}>
                            {/* Phone frame */}
                            <View style={styles.phoneFrame}>
                                {/* Phone screen content */}
                                <View style={styles.phoneScreen}>
                                    {/* Waveform bars in center */}
                                    <View style={styles.waveformArea}>
                                        {[12, 20, 28, 24, 16].map((h, i) => (
                                            <View
                                                key={i}
                                                style={[styles.waveBar, { height: h }]}
                                            />
                                        ))}
                                    </View>

                                    {/* Bottom area with home indicator and swipe gesture */}
                                    <View style={styles.phoneBottom}>
                                        {/* Home indicator line */}
                                        <View style={styles.homeIndicator} />

                                        {/* Animated swipe finger/circle */}
                                        <Animated.View
                                            style={[
                                                styles.swipeFinger,
                                                {
                                                    opacity: fingerOpacity,
                                                    transform: [{ translateX: fingerTranslateX }],
                                                },
                                            ]}
                                        />
                                    </View>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* Bottom explanatory text */}
                    {isReady && (
                        <Text style={styles.explanationText}>
                            We wish you didn't have to switch apps{'\n'}
                            to use Aivo, but Apple requires this step{'\n'}
                            to activate the microphone
                        </Text>
                    )}

                </View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    safeArea: {
        flex: 1,
    },
    closeButton: {
        position: 'absolute',
        top: 60,
        right: 20,
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
    },
    closeIcon: {
        fontSize: 20,
        color: '#AAAAAA',
        fontWeight: '300',
    },
    mainContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
    },
    title: {
        fontSize: 26,
        fontWeight: '700',
        color: '#1A1A1A',
        textAlign: 'center',
        marginBottom: 32,
    },
    // Phone mockup
    phoneMockup: {
        alignItems: 'center',
        marginBottom: 40,
    },
    phoneFrame: {
        width: SCREEN_WIDTH * 0.55,
        height: SCREEN_WIDTH * 0.85,
        borderRadius: 28,
        borderWidth: 3,
        borderColor: '#2A2A2A',
        backgroundColor: '#FFFFFF',
        overflow: 'hidden',
        // Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 8,
    },
    phoneScreen: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    waveformArea: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        flex: 1,
    },
    waveBar: {
        width: 4,
        borderRadius: 2,
        backgroundColor: '#CCCCCC',
    },
    phoneBottom: {
        width: '100%',
        alignItems: 'center',
        paddingBottom: 12,
    },
    homeIndicator: {
        width: 100,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#1A1A1A',
        marginBottom: 8,
    },
    swipeFinger: {
        position: 'absolute',
        bottom: 6,
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(180, 180, 180, 0.6)',
        borderWidth: 1,
        borderColor: 'rgba(160, 160, 160, 0.4)',
    },
    // Text
    explanationText: {
        fontSize: 16,
        color: '#666666',
        textAlign: 'center',
        lineHeight: 24,
    },
    processingText: {
        fontSize: 22,
        fontWeight: '600',
        color: '#1A1A1A',
        textAlign: 'center',
    },
    errorText: {
        fontSize: 16,
        color: '#FF4444',
        textAlign: 'center',
    },
});
