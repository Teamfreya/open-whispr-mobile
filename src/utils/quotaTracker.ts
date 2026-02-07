import { SharedDefaults } from './SharedDefaults';

const WEEKLY_WORDS_KEY = 'aivoWeeklyWordsUsed';
const WEEK_START_KEY = 'aivoWeekStartDate';
const IS_PRO_KEY = 'aivoIsPro';
const WEEKLY_LIMIT_KEY = 'aivoWeeklyWordLimit';

const BASIC_WEEKLY_LIMIT = 1000;

/**
 * Get the start of the current week (Monday 00:00 UTC).
 */
function getWeekStart(): number {
    const now = new Date();
    const day = now.getUTCDay(); // 0 = Sunday, 1 = Monday, ...
    const diff = day === 0 ? 6 : day - 1; // days since Monday
    const monday = new Date(now);
    monday.setUTCDate(now.getUTCDate() - diff);
    monday.setUTCHours(0, 0, 0, 0);
    return monday.getTime();
}

/**
 * Check if the stored week has expired and reset if needed.
 */
async function maybeResetWeek(): Promise<void> {
    const storedWeekStart = await SharedDefaults.getValue(WEEK_START_KEY);
    const currentWeekStart = getWeekStart();

    if (!storedWeekStart || storedWeekStart < currentWeekStart) {
        await SharedDefaults.setValue(WEEK_START_KEY, currentWeekStart);
        await SharedDefaults.setValue(WEEKLY_WORDS_KEY, 0);
    }
}

export interface QuotaInfo {
    used: number;
    limit: number;
    remaining: number;
    resetDate: Date;
    isPro: boolean;
}

/**
 * Get current weekly quota info.
 */
export async function getQuotaInfo(): Promise<QuotaInfo> {
    await maybeResetWeek();

    const isPro = (await SharedDefaults.getValue(IS_PRO_KEY)) === true;
    const used = (await SharedDefaults.getValue(WEEKLY_WORDS_KEY)) || 0;
    const limit = isPro ? Infinity : BASIC_WEEKLY_LIMIT;
    const remaining = isPro ? Infinity : Math.max(0, limit - used);

    // Next Monday
    const weekStart = getWeekStart();
    const resetDate = new Date(weekStart + 7 * 24 * 60 * 60 * 1000);

    return { used, limit, remaining, resetDate, isPro };
}

/**
 * Check if there is quota remaining. Pro users always return true.
 */
export async function hasQuotaRemaining(): Promise<boolean> {
    const isPro = (await SharedDefaults.getValue(IS_PRO_KEY)) === true;
    if (isPro) return true;

    await maybeResetWeek();
    const used = (await SharedDefaults.getValue(WEEKLY_WORDS_KEY)) || 0;
    return used < BASIC_WEEKLY_LIMIT;
}

/**
 * Add words to the weekly usage counter.
 */
export async function addWordsToUsage(count: number): Promise<void> {
    await maybeResetWeek();
    const current = (await SharedDefaults.getValue(WEEKLY_WORDS_KEY)) || 0;
    const newTotal = current + count;
    await SharedDefaults.setValue(WEEKLY_WORDS_KEY, newTotal);
}

/**
 * Sync Pro status to SharedDefaults (call after subscription check).
 */
export async function syncProStatus(isPro: boolean): Promise<void> {
    await SharedDefaults.setValue(IS_PRO_KEY, isPro);
    await SharedDefaults.setValue(WEEKLY_LIMIT_KEY, isPro ? -1 : BASIC_WEEKLY_LIMIT);
}
