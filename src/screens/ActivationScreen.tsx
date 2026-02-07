import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';

export default function ActivationScreen() {
    const [permissionStatus, setPermissionStatus] = useState<string>('Requesting permissions...');

    useEffect(() => {
        requestPermissions();
    }, []);

    const requestPermissions = async () => {
        try {
            console.log('🎤 Requesting microphone permission...');

            // Request microphone permission
            const { status: micStatus } = await Audio.requestPermissionsAsync();
            console.log('🎤 Microphone permission:', micStatus);

            if (micStatus === 'granted') {
                // Configure audio session for recording
                await Audio.setAudioModeAsync({
                    allowsRecordingIOS: true,
                    playsInSilentModeIOS: true,
                });

                setPermissionStatus('✓ Permissions granted');
                console.log('✅ Aivo activated with permissions!');
            } else {
                setPermissionStatus('⚠️ Microphone access needed');
                console.log('❌ Microphone permission denied');
            }
        } catch (error) {
            console.error('Permission error:', error);
            setPermissionStatus('Error requesting permissions');
        }
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.iconContainer}>
                    <Text style={styles.icon}>✓</Text>
                </View>

                <Text style={styles.title}>Aivo mode enabled</Text>
                <Text style={styles.permissionText}>{permissionStatus}</Text>

                <View style={styles.instructionContainer}>
                    <Text style={styles.arrow}>←</Text>
                    <Text style={styles.instruction}>Swipe to return</Text>
                </View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFEB',
    },
    safeArea: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#9966FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 30,
    },
    icon: {
        fontSize: 50,
        color: '#FFFFFF',
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 12,
    },
    permissionText: {
        fontSize: 14,
        color: '#666666',
        marginBottom: 80,
    },
    instructionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    arrow: {
        fontSize: 32,
        color: '#9966FF',
    },
    instruction: {
        fontSize: 16,
        color: '#666666',
    },
});
