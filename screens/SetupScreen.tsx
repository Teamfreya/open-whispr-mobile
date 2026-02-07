import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import * as SharedPreferences from 'react-native-shared-preferences';

export default function SetupScreen({ navigation }: any) {
    useEffect(() => {
        completeSetup();
    }, []);

    const completeSetup = async () => {
        try {
            console.log('🔧 Completing keyboard setup...');

            // Mark setup as completed in App Groups
            await SharedPreferences.setItem('setupCompleted', 'true', {
                appGroup: 'group.com.caroloom.aivo',
            });

            console.log('✅ Setup completed!');

            // Wait a moment then close
            setTimeout(() => {
                // iOS will automatically return to the previous app
                console.log('↩️ Returning to keyboard...');
            }, 500);

        } catch (error) {
            console.error('❌ Setup failed:', error);
        }
    };

    return (
        <View style={styles.container}>
            <ActivityIndicator size="large" color="#9966FF" />
            <Text style={styles.text}>Setting up Aivo Keyboard...</Text>
            <Text style={styles.subtext}>Returning to your app...</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFFFEB',
    },
    text: {
        marginTop: 20,
        fontSize: 18,
        fontWeight: '600',
        color: '#000',
    },
    subtext: {
        marginTop: 8,
        fontSize: 14,
        color: '#666',
    },
});
