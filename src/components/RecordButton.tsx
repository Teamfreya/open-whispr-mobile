import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    withSequence,
    Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { RecordingState } from '../types';

interface RecordButtonProps {
    state: RecordingState;
    duration: number;
    onPress: () => void;
}

export const RecordButton: React.FC<RecordButtonProps> = ({ state, duration, onPress }) => {
    const scale = useSharedValue(1);
    const pulseScale = useSharedValue(1);
    const opacity = useSharedValue(0.3);

    useEffect(() => {
        if (state === 'recording') {
            // Pulse animation for recording
            pulseScale.value = withRepeat(
                withSequence(
                    withTiming(1.2, { duration: 800, easing: Easing.inOut(Easing.ease) }),
                    withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
                ),
                -1,
                false
            );
            opacity.value = withRepeat(
                withSequence(
                    withTiming(0.8, { duration: 800 }),
                    withTiming(0.3, { duration: 800 })
                ),
                -1,
                false
            );
        } else {
            pulseScale.value = withTiming(1, { duration: 200 });
            opacity.value = withTiming(0.3, { duration: 200 });
        }
    }, [state]);

    const animatedPulseStyle = useAnimatedStyle(() => ({
        transform: [{ scale: pulseScale.value }],
        opacity: opacity.value,
    }));

    const animatedButtonStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
        scale.value = withTiming(0.95, { duration: 100 });
    };

    const handlePressOut = () => {
        scale.value = withTiming(1, { duration: 100 });
    };

    const getButtonContent = () => {
        switch (state) {
            case 'recording':
                return {
                    text: 'Recording...',
                    subtext: `${duration.toFixed(1)}s`,
                    colors: ['#ef4444', '#dc2626'] as const,
                };
            case 'processing':
                return {
                    text: 'Processing...',
                    subtext: 'Please wait',
                    colors: ['#3b82f6', '#2563eb'] as const,
                };
            case 'error':
                return {
                    text: 'Error',
                    subtext: 'Tap to retry',
                    colors: ['#f59e0b', '#d97706'] as const,
                };
            default:
                return {
                    text: 'Tap to Record',
                    subtext: 'Voice to Text',
                    colors: ['#8b5cf6', '#7c3aed'] as const,
                };
        }
    };

    const content = getButtonContent();
    const isDisabled = state === 'processing';

    return (
        <View style={styles.container}>
            {/* Pulse ring */}
            {state === 'recording' && (
                <Animated.View style={[styles.pulseRing, animatedPulseStyle]}>
                    <View style={styles.pulseRingInner} />
                </Animated.View>
            )}

            {/* Main button */}
            <Animated.View style={animatedButtonStyle}>
                <Pressable
                    onPress={onPress}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    disabled={isDisabled}
                    style={styles.pressable}
                >
                    <LinearGradient
                        colors={content.colors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.gradient}
                    >
                        <View style={styles.content}>
                            <Text style={styles.mainText}>{content.text}</Text>
                            <Text style={styles.subText}>{content.subtext}</Text>
                        </View>
                    </LinearGradient>
                </Pressable>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    pulseRing: {
        position: 'absolute',
        width: 220,
        height: 220,
        borderRadius: 110,
    },
    pulseRingInner: {
        flex: 1,
        borderRadius: 110,
        borderWidth: 3,
        borderColor: '#ef4444',
    },
    pressable: {
        borderRadius: 100,
        overflow: 'hidden',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    gradient: {
        width: 180,
        height: 180,
        borderRadius: 90,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        alignItems: 'center',
    },
    mainText: {
        fontSize: 20,
        fontWeight: '700',
        color: '#ffffff',
        marginBottom: 4,
    },
    subText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#ffffff',
        opacity: 0.9,
    },
});
