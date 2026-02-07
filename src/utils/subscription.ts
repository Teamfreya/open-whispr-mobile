import Purchases, {
    CustomerInfo,
    PurchasesOffering,
    PurchasesPackage,
} from 'react-native-purchases';
import { Platform } from 'react-native';
import { getStoredUser } from './api';

const REVENUECAT_IOS_API_KEY = 'appl_OqZgmJZsZowJNEnUcPHyfoDyQmn';

export const ENTITLEMENT_ID = 'pro';
export const PRODUCT_ID = 'aivo_pro_monthly';

export interface SubscriptionStatus {
    isPro: boolean;
    isTrialActive: boolean;
    expiresAt?: string;
    willRenew: boolean;
}

let isInitialized = false;

/**
 * Initialize RevenueCat SDK. Call once on app launch.
 */
export async function initializePurchases(): Promise<void> {
    if (isInitialized) return;

    if (Platform.OS !== 'ios') {
        console.log('RevenueCat: Only iOS is supported');
        return;
    }

    try {
        Purchases.configure({
            apiKey: REVENUECAT_IOS_API_KEY,
        });

        // Identify user if signed in
        const user = await getStoredUser();
        if (user?.id) {
            await Purchases.logIn(user.id);
        }

        isInitialized = true;
        console.log('RevenueCat initialized');
    } catch (err) {
        console.error('RevenueCat init error:', err);
    }
}

/**
 * Identify user with RevenueCat (call after sign-in).
 */
export async function identifyUser(userId: string): Promise<void> {
    try {
        await Purchases.logIn(userId);
    } catch (err) {
        console.error('RevenueCat identify error:', err);
    }
}

/**
 * Check current subscription status from RevenueCat.
 */
export async function checkSubscriptionStatus(): Promise<SubscriptionStatus> {
    try {
        const customerInfo: CustomerInfo = await Purchases.getCustomerInfo();
        const proEntitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];

        // Check for entitlement first (production path)
        if (proEntitlement) {
            return {
                isPro: true,
                isTrialActive: proEntitlement.periodType === 'TRIAL',
                expiresAt: proEntitlement.expirationDate || undefined,
                willRenew: proEntitlement.willRenew,
            };
        }

        // Fallback: Check for active subscriptions directly
        // This handles StoreKit Configuration testing where entitlements may not sync
        const activeSubscriptions = customerInfo.activeSubscriptions || [];
        if (activeSubscriptions.length > 0 || customerInfo.allPurchasedProductIdentifiers?.includes(PRODUCT_ID)) {
            console.log('Found active subscription or product purchase (no entitlement)');
            return {
                isPro: true,
                isTrialActive: false,
                willRenew: true,
            };
        }

        return { isPro: false, isTrialActive: false, willRenew: false };
    } catch (err) {
        console.error('RevenueCat status check error:', err);
        return { isPro: false, isTrialActive: false, willRenew: false };
    }
}

/**
 * Get available offerings (price, trial info).
 */
export async function getOfferings(): Promise<PurchasesOffering | null> {
    try {
        const offerings = await Purchases.getOfferings();
        return offerings.current || null;
    } catch (err) {
        console.error('RevenueCat offerings error:', err);
        return null;
    }
}

/**
 * Purchase the Pro plan. Returns updated subscription status.
 */
export async function purchaseProPlan(pkg?: PurchasesPackage): Promise<SubscriptionStatus> {
    try {
        let targetPackage = pkg;

        if (!targetPackage) {
            const offering = await getOfferings();
            targetPackage = offering?.monthly || offering?.availablePackages[0] || null;
        }

        if (!targetPackage) {
            throw new Error('No subscription package available');
        }

        const { customerInfo } = await Purchases.purchasePackage(targetPackage);
        const proEntitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];

        // Check for entitlement first (production path)
        if (proEntitlement) {
            return {
                isPro: true,
                isTrialActive: proEntitlement.periodType === 'TRIAL',
                expiresAt: proEntitlement.expirationDate || undefined,
                willRenew: proEntitlement.willRenew,
            };
        }

        // Fallback: Check for active subscriptions directly
        // This handles StoreKit Configuration testing where entitlements may not sync
        const activeSubscriptions = customerInfo.activeSubscriptions || [];
        console.log('Active subscriptions:', activeSubscriptions);

        if (activeSubscriptions.length > 0 || customerInfo.allPurchasedProductIdentifiers?.includes(PRODUCT_ID)) {
            console.log('Purchase successful - found active subscription or product purchase');
            return {
                isPro: true,
                isTrialActive: false, // Can't determine trial status without entitlement
                willRenew: true,
            };
        }

        // No entitlement and no active subscription found
        console.log('Purchase completed but no entitlement or subscription found');
        return { isPro: false, isTrialActive: false, willRenew: false };
    } catch (err: any) {
        if (err.userCancelled) {
            // User cancelled the purchase — not an error
            return checkSubscriptionStatus();
        }
        throw err;
    }
}

/**
 * Restore previous purchases.
 */
export async function restorePurchases(): Promise<SubscriptionStatus> {
    try {
        const customerInfo = await Purchases.restorePurchases();
        const proEntitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];

        // Check for entitlement first (production path)
        if (proEntitlement) {
            return {
                isPro: true,
                isTrialActive: proEntitlement.periodType === 'TRIAL',
                expiresAt: proEntitlement.expirationDate || undefined,
                willRenew: proEntitlement.willRenew,
            };
        }

        // Fallback: Check for active subscriptions directly
        // This handles StoreKit Configuration testing where entitlements may not sync
        const activeSubscriptions = customerInfo.activeSubscriptions || [];
        if (activeSubscriptions.length > 0 || customerInfo.allPurchasedProductIdentifiers?.includes(PRODUCT_ID)) {
            console.log('Restored: found active subscription or product purchase (no entitlement)');
            return {
                isPro: true,
                isTrialActive: false,
                willRenew: true,
            };
        }

        return { isPro: false, isTrialActive: false, willRenew: false };
    } catch (err) {
        console.error('RevenueCat restore error:', err);
        throw err;
    }
}
