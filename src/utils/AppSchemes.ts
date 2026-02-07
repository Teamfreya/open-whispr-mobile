// App URL Scheme lookup table for auto-return feature
// Maps bundle IDs to URL schemes for popular apps
// When the keyboard opens Aivo to activate the mic, we use this to
// jump back to the source app automatically instead of requiring a swipe

export interface AppSchemeEntry {
    bundleId: string;
    scheme: string;
    name: string;
}

// Comprehensive list of popular iOS app URL schemes
// These are used to auto-return to the source app after mic activation
export const APP_SCHEMES: AppSchemeEntry[] = [
    // Messaging
    { bundleId: 'com.apple.MobileSMS', scheme: 'sms://', name: 'Messages' },
    { bundleId: 'com.apple.mobilemail', scheme: 'mailto://', name: 'Mail' },
    { bundleId: 'net.whatsapp.WhatsApp', scheme: 'whatsapp://', name: 'WhatsApp' },
    { bundleId: 'ph.telegra.Telegraph', scheme: 'tg://', name: 'Telegram' },
    { bundleId: 'com.facebook.Messenger', scheme: 'fb-messenger://', name: 'Messenger' },
    { bundleId: 'com.skype.skype', scheme: 'skype://', name: 'Skype' },
    { bundleId: 'com.viber', scheme: 'viber://', name: 'Viber' },
    { bundleId: 'jp.naver.line', scheme: 'line://', name: 'LINE' },
    { bundleId: 'com.kakao.KakaoTalk', scheme: 'kakaotalk://', name: 'KakaoTalk' },
    { bundleId: 'org.whispersystems.signal', scheme: 'sgnl://', name: 'Signal' },
    { bundleId: 'com.discord.Discord', scheme: 'discord://', name: 'Discord' },
    { bundleId: 'com.slack.Slack', scheme: 'slack://', name: 'Slack' },
    { bundleId: 'com.microsoft.teams', scheme: 'msteams://', name: 'Microsoft Teams' },
    { bundleId: 'com.google.hangouts', scheme: 'com.google.hangouts://', name: 'Google Chat' },
    { bundleId: 'com.wechat.xin', scheme: 'weixin://', name: 'WeChat' },

    // Social Media
    { bundleId: 'com.burbn.instagram', scheme: 'instagram://', name: 'Instagram' },
    { bundleId: 'com.facebook.Facebook', scheme: 'fb://', name: 'Facebook' },
    { bundleId: 'com.atebits.Tweetie2', scheme: 'twitter://', name: 'X (Twitter)' },
    { bundleId: 'com.zhiliaoapp.musically', scheme: 'snssdk1128://', name: 'TikTok' },
    { bundleId: 'com.linkedin.LinkedIn', scheme: 'linkedin://', name: 'LinkedIn' },
    { bundleId: 'com.snapchat.Snapchat', scheme: 'snapchat://', name: 'Snapchat' },
    { bundleId: 'com.reddit.Reddit', scheme: 'reddit://', name: 'Reddit' },
    { bundleId: 'com.pinterest', scheme: 'pinterest://', name: 'Pinterest' },
    { bundleId: 'com.toyopagroup.picaboo', scheme: 'snapchat://', name: 'Snapchat' },
    { bundleId: 'com.tumblr.Tumblr', scheme: 'tumblr://', name: 'Tumblr' },
    { bundleId: 'tv.twitch', scheme: 'twitch://', name: 'Twitch' },
    { bundleId: 'com.google.ios.youtube', scheme: 'youtube://', name: 'YouTube' },
    { bundleId: 'com.threads.threads', scheme: 'barcelona://', name: 'Threads' },
    { bundleId: 'com.bluesky.Bluesky', scheme: 'bluesky://', name: 'Bluesky' },

    // Productivity
    { bundleId: 'com.apple.mobilenotes', scheme: 'mobilenotes://', name: 'Notes' },
    { bundleId: 'com.apple.reminders', scheme: 'x-apple-reminderkit://', name: 'Reminders' },
    { bundleId: 'com.microsoft.Office.Word', scheme: 'ms-word://', name: 'Word' },
    { bundleId: 'com.microsoft.Office.Excel', scheme: 'ms-excel://', name: 'Excel' },
    { bundleId: 'com.microsoft.Office.Powerpoint', scheme: 'ms-powerpoint://', name: 'PowerPoint' },
    { bundleId: 'com.microsoft.Office.Outlook', scheme: 'ms-outlook://', name: 'Outlook' },
    { bundleId: 'com.microsoft.onenote', scheme: 'onenote://', name: 'OneNote' },
    { bundleId: 'com.google.Gmail', scheme: 'googlegmail://', name: 'Gmail' },
    { bundleId: 'com.google.Docs', scheme: 'googledocs://', name: 'Google Docs' },
    { bundleId: 'com.google.Sheets', scheme: 'googlesheets://', name: 'Google Sheets' },
    { bundleId: 'com.google.Drive', scheme: 'googledrive://', name: 'Google Drive' },
    { bundleId: 'com.google.Maps', scheme: 'comgooglemaps://', name: 'Google Maps' },
    { bundleId: 'com.todoist.ios', scheme: 'todoist://', name: 'Todoist' },
    { bundleId: 'com.culturedcode.ThingsiPhone', scheme: 'things://', name: 'Things 3' },
    { bundleId: 'com.notion.id', scheme: 'notion://', name: 'Notion' },
    { bundleId: 'is.workflow.my.app', scheme: 'shortcuts://', name: 'Shortcuts' },
    { bundleId: 'com.flexibits.fantastical2.iphone', scheme: 'fantastical2://', name: 'Fantastical' },
    { bundleId: 'com.readdle.Spark', scheme: 'readdle-spark://', name: 'Spark' },
    { bundleId: 'com.agiletortoise.Drafts-OSS', scheme: 'drafts://', name: 'Drafts' },
    { bundleId: 'md.obsidian', scheme: 'obsidian://', name: 'Obsidian' },
    { bundleId: 'com.bear-writer.bear', scheme: 'bear://', name: 'Bear' },
    { bundleId: 'com.evernote.iPhone.Evernote', scheme: 'evernote://', name: 'Evernote' },

    // Browsers
    { bundleId: 'com.apple.mobilesafari', scheme: 'x-web-search://', name: 'Safari' },
    { bundleId: 'com.google.chrome.ios', scheme: 'googlechrome://', name: 'Chrome' },
    { bundleId: 'org.mozilla.ios.Firefox', scheme: 'firefox://', name: 'Firefox' },
    { bundleId: 'com.brave.ios.browser', scheme: 'brave://', name: 'Brave' },
    { bundleId: 'com.opera.OperaTouch', scheme: 'touch-http://', name: 'Opera' },
    { bundleId: 'com.duckduckgo.mobile.ios', scheme: 'ddgQuickLink://', name: 'DuckDuckGo' },
    { bundleId: 'com.microsoft.msedge', scheme: 'microsoft-edge://', name: 'Edge' },

    // Entertainment
    { bundleId: 'com.spotify.client', scheme: 'spotify://', name: 'Spotify' },
    { bundleId: 'com.netflix.Netflix', scheme: 'nflx://', name: 'Netflix' },
    { bundleId: 'com.disney.disneyplus', scheme: 'disneyplus://', name: 'Disney+' },

    // Finance & Shopping
    { bundleId: 'com.paypal.PPClient', scheme: 'paypal://', name: 'PayPal' },
    { bundleId: 'com.venmo.Venmo', scheme: 'venmo://', name: 'Venmo' },
    { bundleId: 'com.amazon.Amazon', scheme: 'com.amazon.mobile.shopping://', name: 'Amazon' },
    { bundleId: 'com.ebay.iphone', scheme: 'ebay://', name: 'eBay' },
    { bundleId: 'de.klarna.app', scheme: 'klarna://', name: 'Klarna' },

    // Nordic-specific apps
    { bundleId: 'no.dnb.mobilbank', scheme: 'dnb://', name: 'DNB' },
    { bundleId: 'com.vipps.Vipps', scheme: 'vipps://', name: 'Vipps' },
    { bundleId: 'se.swish.Swish', scheme: 'swish://', name: 'Swish' },
    { bundleId: 'dk.mobilepay.MobilePay', scheme: 'mobilepay://', name: 'MobilePay' },
    { bundleId: 'fi.nordea.MobileBank', scheme: 'nordea://', name: 'Nordea' },
];

// Build a fast lookup map from bundleId to scheme
const BUNDLE_TO_SCHEME = new Map<string, string>();
for (const entry of APP_SCHEMES) {
    BUNDLE_TO_SCHEME.set(entry.bundleId, entry.scheme);
}

// Get return URL scheme for a bundle ID
export function getReturnScheme(bundleId: string): string | null {
    return BUNDLE_TO_SCHEME.get(bundleId) || null;
}

// Get all URL schemes (for LSApplicationQueriesSchemes)
export function getAllSchemes(): string[] {
    const schemes = new Set<string>();
    for (const entry of APP_SCHEMES) {
        // Extract scheme name without ://
        const schemeName = entry.scheme.replace('://', '');
        schemes.add(schemeName);
    }
    return Array.from(schemes);
}
