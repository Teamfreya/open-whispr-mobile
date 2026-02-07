import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface TranscriptionCardProps {
    text: string;
    index: number;
}

export const TranscriptionCard: React.FC<TranscriptionCardProps> = ({ text, index }) => {
    const handleCopy = async () => {
        await Clipboard.setStringAsync(text);
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };

    return (
        <Animated.View
            entering={FadeInDown.delay(index * 50).springify()}
            style={styles.container}
        >
            <Pressable onPress={handleCopy} style={styles.pressable}>
                <View style={styles.card}>
                    <Text style={styles.text} numberOfLines={3}>
                        {text}
                    </Text>
                    <Text style={styles.hint}>Tap to copy</Text>
                </View>
            </Pressable>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 12,
    },
    pressable: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    card: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.15)',
    },
    text: {
        fontSize: 16,
        color: '#ffffff',
        lineHeight: 24,
        marginBottom: 8,
    },
    hint: {
        fontSize: 12,
        color: '#ffffff',
        opacity: 0.5,
        fontStyle: 'italic',
    },
});
