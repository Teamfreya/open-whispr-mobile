import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    Pressable,
    Dimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PURPLE = '#9966FF';

export type UpgradeModalVariant =
    | 'time_saved'      // After transcription showing time saved
    | 'limit_warning'   // Approaching weekly limit
    | 'limit_reached'   // Hit the limit
    | 'pro_feature';    // Tried to use a pro feature

interface UpgradeModalProps {
    visible: boolean;
    variant: UpgradeModalVariant;
    onClose: () => void;
    onUpgrade: () => void;
    timeSaved?: number;     // Minutes saved (for time_saved variant)
    wordCount?: number;     // Words in this transcription
    featureName?: string;   // Name of pro feature attempted
}

const CONTENT: Record<UpgradeModalVariant, {
    icon: string;
    iconColor: string;
    title: string;
    subtitle: string | ((props: UpgradeModalProps) => string);
    ctaText: string;
    dismissText: string;
}> = {
    time_saved: {
        icon: 'clock',
        iconColor: '#4CAF50',
        title: 'Nice work!',
        subtitle: (props) => `You just saved ${props.wordCount ? Math.ceil(props.wordCount / 40) : 1} minute${(props.wordCount && props.wordCount > 40) ? 's' : ''} of typing. Upgrade for unlimited transcriptions.`,
        ctaText: 'Unlock Unlimited',
        dismissText: 'Maybe later',
    },
    limit_warning: {
        icon: 'alert-triangle',
        iconColor: '#FF9800',
        title: 'Running low',
        subtitle: 'You\'re almost at your weekly limit. Upgrade now to keep transcribing without interruption.',
        ctaText: 'Upgrade to Pro',
        dismissText: 'Remind me later',
    },
    limit_reached: {
        icon: 'alert-circle',
        iconColor: '#E53935',
        title: 'Weekly limit reached',
        subtitle: 'You\'ve used all your free words this week. Upgrade to Pro for unlimited voice-to-text.',
        ctaText: 'Unlock Unlimited',
        dismissText: 'Wait until reset',
    },
    pro_feature: {
        icon: 'lock',
        iconColor: PURPLE,
        title: 'Pro Feature',
        subtitle: (props) => `${props.featureName || 'This feature'} is available with Aivo Pro. Start your free trial to unlock it.`,
        ctaText: 'Start Free Trial',
        dismissText: 'Not now',
    },
};

export default function UpgradeModal({
    visible,
    variant,
    onClose,
    onUpgrade,
    timeSaved,
    wordCount,
    featureName,
}: UpgradeModalProps) {
    const content = CONTENT[variant];
    const subtitle = typeof content.subtitle === 'function'
        ? content.subtitle({ visible, variant, onClose, onUpgrade, timeSaved, wordCount, featureName })
        : content.subtitle;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <View style={styles.modal}>
                    {/* Icon */}
                    <View style={[styles.iconContainer, { backgroundColor: `${content.iconColor}20` }]}>
                        <Feather name={content.icon as any} size={32} color={content.iconColor} />
                    </View>

                    {/* Content */}
                    <Text style={styles.title}>{content.title}</Text>
                    <Text style={styles.subtitle}>{subtitle}</Text>

                    {/* Benefits */}
                    <View style={styles.benefits}>
                        <View style={styles.benefitRow}>
                            <Feather name="check-circle" size={18} color={PURPLE} />
                            <Text style={styles.benefitText}>Unlimited words</Text>
                        </View>
                        <View style={styles.benefitRow}>
                            <Feather name="check-circle" size={18} color={PURPLE} />
                            <Text style={styles.benefitText}>All voice modes</Text>
                        </View>
                        <View style={styles.benefitRow}>
                            <Feather name="check-circle" size={18} color={PURPLE} />
                            <Text style={styles.benefitText}>Priority support</Text>
                        </View>
                    </View>

                    {/* CTA Button */}
                    <Pressable style={styles.ctaButton} onPress={onUpgrade}>
                        <Text style={styles.ctaButtonText}>{content.ctaText}</Text>
                    </Pressable>

                    {/* Dismiss */}
                    <Pressable style={styles.dismissButton} onPress={onClose}>
                        <Text style={styles.dismissText}>{content.dismissText}</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    modal: {
        width: SCREEN_WIDTH - 48,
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
    iconContainer: {
        width: 72,
        height: 72,
        borderRadius: 36,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#1A1A1A',
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#666666',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 20,
    },
    benefits: {
        width: '100%',
        backgroundColor: '#FAF8F5',
        borderRadius: 12,
        padding: 16,
        gap: 12,
        marginBottom: 20,
    },
    benefitRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    benefitText: {
        fontSize: 15,
        color: '#1A1A1A',
        fontWeight: '500',
    },
    ctaButton: {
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
    ctaButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    dismissButton: {
        paddingVertical: 14,
    },
    dismissText: {
        fontSize: 15,
        color: '#888888',
    },
});
