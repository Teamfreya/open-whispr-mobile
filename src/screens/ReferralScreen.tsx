import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Share,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { getReferralStats, getStoredUser, ReferralStats, ReferredUser } from '../utils/api';

const PURPLE = '#6C5CE7';

function StepItem({ number, title, desc }: { number: number; title: string; desc: string }) {
    return (
        <View style={styles.stepRow}>
            <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{number}</Text>
            </View>
            <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>{title}</Text>
                <Text style={styles.stepDesc}>{desc}</Text>
            </View>
        </View>
    );
}

export default function ReferralScreen() {
    const navigation = useNavigation<any>();
    const [stats, setStats] = useState<ReferralStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);
    const [userName, setUserName] = useState('Aivo User');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const user = await getStoredUser();
            if (user?.name) setUserName(user.name);

            try {
                const referralStats = await getReferralStats();
                setStats(referralStats);
            } catch (apiErr) {
                console.error('Failed to load referral stats from API:', apiErr);
                // Fall back to cached user data (has referralCode from sign-in)
                if (user?.referralCode) {
                    setStats({
                        referralCode: user.referralCode,
                        referralCount: user.referralCount || 0,
                        referralLink: `https://aivolabs.eu/r/${user.referralCode}`,
                        userName: user.name || 'Aivo User',
                        referredUsers: [],
                    });
                }
            }
        } catch (err) {
            console.error('Failed to load referral data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = async () => {
        if (!stats?.referralLink) return;
        await Clipboard.setStringAsync(stats.referralLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleShare = async () => {
        if (!stats?.referralLink) return;
        try {
            await Share.share({
                message: `Try Aivo - the Nordic voice keyboard! Sign up with my referral link: ${stats.referralLink}`,
            });
        } catch { }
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
                    <Text style={styles.headerTitle}>Referrals</Text>
                    <View style={styles.headerSpacer} />
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.contentContainer}
                    showsVerticalScrollIndicator={false}
                >
                    {loading ? (
                        <ActivityIndicator size="large" color={PURPLE} style={{ marginTop: 60 }} />
                    ) : !stats?.referralCode ? (
                        <View style={styles.card}>
                            <Text style={styles.noAuthText}>
                                Sign in to get your referral code and start inviting friends.
                            </Text>
                        </View>
                    ) : (
                        <>
                            {/* Title */}
                            <Text style={styles.giftTitle}>
                                Invite a friend{'\n'}to Aivo
                            </Text>

                            {/* Branded Card */}
                            <View style={styles.brandCard}>
                                <View style={styles.brandCardWave} />
                                <Text style={styles.brandCardLabel}>AIVO KEYBOARD</Text>
                                <Text style={styles.brandCardTitle}>NORDIC VOICE KEYBOARD</Text>
                                <View style={styles.brandCardBadge}>
                                    <Text style={styles.brandCardBadgeText}>
                                        Invited by {userName}
                                    </Text>
                                </View>
                            </View>

                            {/* How it works */}
                            <Text style={styles.sectionLabel}>How it works</Text>
                            <View style={styles.card}>
                                <StepItem
                                    number={1}
                                    title="Share your invite"
                                    desc="Send your unique link to friends"
                                />
                                <StepItem
                                    number={2}
                                    title="They sign up using your link"
                                    desc="They download Aivo and enter your code"
                                />
                                <StepItem
                                    number={3}
                                    title="Build the community"
                                    desc="Track how many friends you've invited!"
                                />
                            </View>

                            {/* Referral Link */}
                            <View style={styles.linkRow}>
                                <View style={styles.linkField}>
                                    <Feather name="link" size={14} color="#666" />
                                    <Text style={styles.linkText} numberOfLines={1}>
                                        {stats.referralLink}
                                    </Text>
                                </View>
                                <Pressable style={styles.copyButton} onPress={handleCopy}>
                                    <Text style={styles.copyButtonText}>
                                        {copied ? 'Copied!' : 'Copy'}
                                    </Text>
                                </Pressable>
                            </View>

                            {/* Share Button */}
                            <Pressable style={styles.shareButton} onPress={handleShare}>
                                <Text style={styles.shareButtonText}>Share Invite</Text>
                            </Pressable>

                            {/* Divider */}
                            <View style={styles.divider} />

                            {/* Stats */}
                            {stats.referralCount > 0 ? (
                                <View style={styles.statsCard}>
                                    <Text style={styles.statsText}>
                                        You've referred{' '}
                                        <Text style={styles.statsBold}>
                                            {stats.referralCount} {stats.referralCount === 1 ? 'person' : 'people'}
                                        </Text>
                                        {' '}to Aivo!
                                    </Text>
                                </View>
                            ) : (
                                <Text style={styles.noReferralsText}>
                                    Share your link to start inviting friends!
                                </Text>
                            )}

                            {/* Past Invites List */}
                            {stats.referredUsers && stats.referredUsers.length > 0 && (
                                <View style={styles.pastInvitesSection}>
                                    <Text style={styles.pastInvitesTitle}>Past Invites</Text>
                                    <Text style={styles.pastInvitesSubtitle}>People who signed up with your code</Text>

                                    <View style={styles.invitesList}>
                                        {stats.referredUsers.map((user, index) => (
                                            <View key={user.email || index} style={styles.inviteRow}>
                                                <View style={styles.inviteAvatar}>
                                                    {user.name ? (
                                                        <Text style={styles.inviteAvatarText}>
                                                            {user.name.charAt(0).toUpperCase()}
                                                        </Text>
                                                    ) : (
                                                        <Feather name="user" size={16} color="#999" />
                                                    )}
                                                </View>
                                                <Text style={styles.inviteEmail} numberOfLines={1}>
                                                    {user.email || 'Anonymous user'}
                                                </Text>
                                                <View style={styles.rewardBadge}>
                                                    <Text style={styles.rewardBadgeText}>Signed up</Text>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            )}
                        </>
                    )}

                    <View style={{ height: 40 }} />
                </ScrollView>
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
    giftTitle: {
        fontSize: 34,
        fontWeight: '300',
        color: '#1A1A1A',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 42,
    },
    // Branded Card
    brandCard: {
        backgroundColor: PURPLE,
        borderRadius: 20,
        padding: 28,
        marginBottom: 28,
        alignItems: 'center',
        overflow: 'hidden',
    },
    brandCardWave: {
        position: 'absolute',
        top: -30,
        right: -40,
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    brandCardLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.7)',
        letterSpacing: 2,
        marginBottom: 8,
    },
    brandCardTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#FFFFFF',
        letterSpacing: 1,
        marginBottom: 16,
    },
    brandCardBadge: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 6,
    },
    brandCardBadgeText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#FFFFFF',
    },
    // How it works
    sectionLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: '#888888',
        marginBottom: 10,
        marginLeft: 4,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
    },
    stepRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 14,
        marginBottom: 16,
    },
    stepNumber: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: PURPLE,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepNumberText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    stepTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1A1A1A',
        marginBottom: 2,
    },
    stepDesc: {
        fontSize: 13,
        color: '#888888',
    },
    // Link row
    linkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 16,
    },
    linkField: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 14,
        gap: 8,
    },
    linkIcon: {
        fontSize: 14,
    },
    linkText: {
        flex: 1,
        fontSize: 14,
        color: '#666666',
    },
    copyButton: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        paddingHorizontal: 20,
        paddingVertical: 14,
    },
    copyButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: PURPLE,
    },
    // Share button
    shareButton: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        paddingVertical: 18,
        alignItems: 'center',
        marginBottom: 24,
    },
    shareButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    divider: {
        height: 1,
        backgroundColor: '#E0DEDA',
        marginBottom: 20,
    },
    // Stats
    statsCard: {
        backgroundColor: '#FFF8E1',
        borderRadius: 12,
        padding: 16,
    },
    statsText: {
        fontSize: 15,
        color: '#1A1A1A',
        lineHeight: 22,
    },
    statsBold: {
        fontWeight: '700',
    },
    noReferralsText: {
        fontSize: 14,
        color: '#888888',
        textAlign: 'center',
    },
    noAuthText: {
        fontSize: 16,
        color: '#666666',
        textAlign: 'center',
        lineHeight: 24,
    },
    // Past Invites
    pastInvitesSection: {
        marginTop: 24,
    },
    pastInvitesTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 4,
    },
    pastInvitesSubtitle: {
        fontSize: 14,
        color: '#888888',
        marginBottom: 16,
    },
    invitesList: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        overflow: 'hidden',
    },
    inviteRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    inviteAvatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#F0F0F0',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    inviteAvatarText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666666',
    },
    inviteEmail: {
        flex: 1,
        fontSize: 14,
        color: '#1A1A1A',
        marginRight: 8,
    },
    rewardBadge: {
        backgroundColor: '#E8F5E9',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: '#C8E6C9',
    },
    rewardBadgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#4CAF50',
    },
});
