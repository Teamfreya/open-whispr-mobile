import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    Animated,
    Dimensions,
    Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PANEL_WIDTH = SCREEN_WIDTH * 0.75;

interface SidePanelProps {
    visible: boolean;
    onClose: () => void;
    onNavigate: (screen: string) => void;
    userName?: string;
    userEmail?: string;
    isPro?: boolean;
}

export default function SidePanel({
    visible,
    onClose,
    onNavigate,
    userName = 'Aivo User',
    userEmail = '',
    isPro = false,
}: SidePanelProps) {
    const slideAnim = useRef(new Animated.Value(-PANEL_WIDTH)).current;
    const backdropOpacity = useRef(new Animated.Value(0)).current;
    const insets = useSafeAreaInsets();

    const initials = userName
        .split(' ')
        .map(n => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 250,
                    useNativeDriver: true,
                }),
                Animated.timing(backdropOpacity, {
                    toValue: 1,
                    duration: 250,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: -PANEL_WIDTH,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(backdropOpacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [visible]);

    if (!visible) return null;

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {/* Backdrop */}
            <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
            </Animated.View>

            {/* Panel */}
            <Animated.View
                style={[
                    styles.panel,
                    {
                        width: PANEL_WIDTH,
                        transform: [{ translateX: slideAnim }],
                        paddingTop: insets.top + 16,
                        paddingBottom: insets.bottom + 16,
                    },
                ]}
            >
                {/* User Profile */}
                <View style={styles.profileSection}>
                    <View style={styles.avatar}>
                        {initials && initials !== 'AU' ? (
                            <Text style={styles.avatarText}>{initials}</Text>
                        ) : (
                            <Feather name="user" size={24} color="#999" />
                        )}
                    </View>
                    <View style={styles.nameRow}>
                        <Text style={styles.userName} numberOfLines={1}>{userName}</Text>
                        <View style={[styles.planBadge, isPro && styles.planBadgePro]}>
                            <Text style={[styles.planBadgeText, isPro && styles.planBadgeTextPro]}>
                                {isPro ? 'Pro' : 'Basic'}
                            </Text>
                        </View>
                    </View>
                    {userEmail ? (
                        <Text style={styles.userEmail} numberOfLines={1}>{userEmail}</Text>
                    ) : null}
                </View>

                <View style={styles.divider} />

                {/* Menu Items */}
                <View style={styles.menuSection}>
                    {!isPro && (
                        <Pressable
                            style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
                            onPress={() => {
                                onClose();
                                onNavigate('Plans');
                            }}
                        >
                            <View style={styles.menuIconContainer}>
                                <Feather name="zap" size={20} color="#9966FF" />
                            </View>
                            <Text style={[styles.menuLabel, { color: '#9966FF' }]}>Upgrade to Pro</Text>
                        </Pressable>
                    )}

                    <Pressable
                        style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
                        onPress={() => {
                            onClose();
                            onNavigate('Referral');
                        }}
                    >
                        <View style={styles.menuIconContainer}>
                            <Feather name="gift" size={20} color="#555" />
                        </View>
                        <Text style={styles.menuLabel}>Refer a friend</Text>
                    </Pressable>

                    <Pressable
                        style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
                        onPress={() => {
                            onClose();
                            Linking.openURL('mailto:support@caroloom.com');
                        }}
                    >
                        <View style={styles.menuIconContainer}>
                            <Feather name="message-circle" size={20} color="#555" />
                        </View>
                        <Text style={styles.menuLabel}>Talk to Support</Text>
                    </Pressable>
                </View>

                {/* Spacer */}
                <View style={{ flex: 1 }} />

                <View style={styles.divider} />

                {/* Bottom Items */}
                <View style={styles.bottomSection}>
                    <Pressable
                        style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
                        onPress={() => {
                            onClose();
                            onNavigate('Settings');
                        }}
                    >
                        <View style={styles.menuIconContainer}>
                            <Feather name="settings" size={20} color="#555" />
                        </View>
                        <Text style={styles.menuLabel}>Settings</Text>
                    </Pressable>

                    <Pressable
                        style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
                        onPress={() => {
                            onClose();
                            onNavigate('Account');
                        }}
                    >
                        <View style={styles.menuIconContainer}>
                            <Feather name="user" size={20} color="#555" />
                        </View>
                        <Text style={styles.menuLabel}>Account</Text>
                    </Pressable>
                </View>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    panel: {
        position: 'absolute',
        top: 0,
        left: 0,
        bottom: 0,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 24,
        shadowColor: '#000',
        shadowOffset: { width: 2, height: 0 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 10,
    },
    profileSection: {
        marginBottom: 8,
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#F0F0F0',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 14,
    },
    avatarText: {
        fontSize: 20,
        fontWeight: '600',
        color: '#666',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 4,
    },
    userName: {
        fontSize: 22,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    userEmail: {
        fontSize: 13,
        color: '#888888',
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: '#F0F0F0',
        marginVertical: 16,
    },
    menuSection: {
        gap: 2,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 13,
        paddingHorizontal: 4,
        borderRadius: 10,
        gap: 14,
    },
    menuItemPressed: {
        backgroundColor: '#F5F5F5',
    },
    menuIconContainer: {
        width: 24,
        height: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    menuLabel: {
        fontSize: 16,
        fontWeight: '500',
        color: '#1A1A1A',
    },
    planBadge: {
        backgroundColor: '#F0F0F0',
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 2,
    },
    planBadgePro: {
        backgroundColor: '#F0E6FF',
    },
    planBadgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#888888',
    },
    planBadgeTextPro: {
        color: '#9966FF',
    },
    bottomSection: {
        gap: 2,
    },
});
