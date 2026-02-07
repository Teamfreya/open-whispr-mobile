import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppProvider, useApp } from './src/context/AppContext';
import OnboardingScreen from './src/screens/OnboardingScreen';
import TrialOfferScreen from './src/screens/TrialOfferScreen';
import HomeScreen from './src/screens/HomeScreen';
import ModesScreen from './src/screens/ModesScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import RecordScreen from './src/screens/RecordScreen';
import ActivationScreen from './src/screens/ActivationScreen';
import AccountScreen from './src/screens/AccountScreen';
import ReferralScreen from './src/screens/ReferralScreen';
import PlansScreen from './src/screens/PlansScreen';
import DictionaryScreen from './src/screens/DictionaryScreen';
import SnippetsScreen from './src/screens/SnippetsScreen';
import UpgradeModal, { UpgradeModalVariant } from './src/components/UpgradeModal';
import { ActivityIndicator, View, Linking, Text, StyleSheet, AppState, AppStateStatus, Alert } from 'react-native';
import { SharedDefaults } from './src/utils/SharedDefaults';
import { BackgroundAudioRecorder } from './src/utils/BackgroundAudioRecorder';
import { processWithGemini, cleanupTranscription, DEFAULT_MODES, Mode, buildDictionaryContext } from './src/utils/GeminiAPI';
import { transcribeAudio } from './src/utils/api';
import { LANGUAGES, Language } from './src/types';
import { hasQuotaRemaining, addWordsToUsage } from './src/utils/quotaTracker';
import { LiveActivity } from './src/utils/liveActivity';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Navigation ref for programmatic navigation
const navigationRef = React.createRef<NavigationContainerRef<any>>();

// Global recording state (persists across screen changes)
let globalRecordingPath: string | null = null;
let actionPollInterval: ReturnType<typeof setTimeout> | null = null;
let recordingStartTime: number | null = null;
let isSessionActive = false; // Track if audio session is active for background recording
let lastActivityTime: number | null = null; // Track last user activity for auto-disable
let peakAudioLevel = 0; // Track peak audio level during recording for silence detection
let isAppInBackground = false; // Track app background state for polling throttling
let liveActivityUpdateCounter = 0; // Counter for throttling Live Activity updates in background
let isPollingActive = false; // Guard to prevent multiple polling loops
let lastLiveActivityWordCount = -1; // Track last value to avoid redundant updates

// Helper function to get learned words for Whisper prompt hint
// Includes BOTH manually added dictionary words AND auto-learned corrections
async function getLearnedWordsPrompt(): Promise<string> {
    try {
        const allWords: string[] = [];

        // 1. Get manually added dictionary words (aivoDictionary)
        const dictionaryJson = await SharedDefaults.getValue('aivoDictionary');
        if (dictionaryJson) {
            try {
                const dictionary = JSON.parse(dictionaryJson) as Array<{ word: string }>;
                dictionary.forEach(entry => {
                    if (entry.word) allWords.push(entry.word);
                });
            } catch (e) {
                console.error('Failed to parse dictionary:', e);
            }
        }

        // 2. Get auto-learned corrections (aivoLearnedWords)
        const learnedData = await SharedDefaults.getValue('aivoLearnedWords');
        if (learnedData) {
            try {
                // Handle both string JSON and potential Data format from Swift
                const learned = typeof learnedData === 'string'
                    ? JSON.parse(learnedData)
                    : learnedData;
                if (learned && typeof learned === 'object') {
                    Object.keys(learned).forEach(word => allWords.push(word));
                }
            } catch (e) {
                console.error('Failed to parse learned words:', e);
            }
        }

        // Deduplicate and return
        const uniqueWords = [...new Set(allWords)];
        if (uniqueWords.length === 0) return '';

        // Whisper prompt works best with a sentence-like structure
        // Include the words naturally so Whisper biases toward them
        return uniqueWords.join(', ');
    } catch (e) {
        console.error('getLearnedWordsPrompt error:', e);
        return '';
    }
}

// Ordinal word mappings for list detection
// Supports: English, Norwegian, Swedish, Danish, Finnish, Icelandic
// Note: 'to' excluded in Norwegian/Danish - too ambiguous with English preposition
const ORDINAL_WORDS: Record<string, number> = {
    // English
    'one': 1, 'first': 1, 'firstly': 1,
    'two': 2, 'second': 2, 'secondly': 2,
    'three': 3, 'third': 3, 'thirdly': 3,
    'four': 4, 'fourth': 4, 'fourthly': 4,
    'five': 5, 'fifth': 5, 'fifthly': 5,
    'six': 6, 'sixth': 6, 'sixthly': 6,
    'seven': 7, 'seventh': 7, 'seventhly': 7,
    'eight': 8, 'eighth': 8, 'eighthly': 8,
    'nine': 9, 'ninth': 9, 'ninthly': 9,
    'ten': 10, 'tenth': 10, 'tenthly': 10,
    // Norwegian (excluding 'to')
    'en': 1, 'ett': 1, 'første': 1, 'for det første': 1,
    'andre': 2, 'for det andre': 2,
    'tre': 3, 'tredje': 3, 'for det tredje': 3,
    'fire': 4, 'fjerde': 4, 'for det fjerde': 4,
    'fem': 5, 'femte': 5, 'for det femte': 5,
    'seks': 6, 'sjette': 6,
    'sju': 7, 'syv': 7, 'sjuende': 7, 'syvende': 7,
    'åtte': 8, 'åttende': 8,
    'ni': 9, 'niende': 9,
    'ti': 10, 'tiende': 10,
    // Swedish
    'två': 2, 'andra': 2, 'för det andra': 2,
    'första': 1, 'för det första': 1,
    'fyra': 4, 'fjärde': 4, 'för det fjärde': 4,
    'sex': 6, 'sjätte': 6,
    'sju': 7, 'sjunde': 7,
    'åtta': 8, 'åttonde': 8,
    'nio': 9, 'nionde': 9,
    'tio': 10,
    // Danish (excluding 'to')
    'et': 1,
    'anden': 2, 'andet': 2,
    'otte': 8, 'ottende': 8,
    // Finnish
    'yksi': 1, 'ensimmäinen': 1, 'ensimmäiseksi': 1,
    'kaksi': 2, 'toinen': 2, 'toiseksi': 2,
    'kolme': 3, 'kolmas': 3, 'kolmanneksi': 3,
    'neljä': 4, 'neljäs': 4, 'neljänneksi': 4,
    'viisi': 5, 'viides': 5, 'viidenneksi': 5,
    'kuusi': 6, 'kuudes': 6, 'kuudenneksi': 6,
    'seitsemän': 7, 'seitsemäs': 7,
    'kahdeksan': 8, 'kahdeksas': 8,
    'yhdeksän': 9, 'yhdeksäs': 9,
    'kymmenen': 10, 'kymmenes': 10,
    // Icelandic
    'einn': 1, 'ein': 1, 'eitt': 1, 'fyrst': 1, 'fyrsta': 1,
    'tveir': 2, 'tvær': 2, 'tvö': 2, 'annar': 2, 'önnur': 2, 'annað': 2,
    'þrír': 3, 'þrjár': 3, 'þrjú': 3, 'þriðji': 3, 'þriðja': 3,
    'fjórir': 4, 'fjórar': 4, 'fjögur': 4, 'fjórði': 4, 'fjórða': 4,
    'fimm': 5, 'fimmti': 5, 'fimmta': 5,
    'sex': 6, 'sjötti': 6, 'sjötta': 6,
    'sjö': 7, 'sjöundi': 7, 'sjöunda': 7,
    'átta': 8, 'áttundi': 8, 'áttunda': 8,
    'níu': 9, 'níundi': 9, 'níunda': 9,
    'tíu': 10, 'tíundi': 10, 'tíunda': 10,
};

// Helper to capitalize first letter
function capitalizeFirst(str: string): string {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Fix common Whisper transcription errors
 * These are well-known limitations of the Whisper model
 */
function fixWhisperGrammarErrors(text: string): string {
    if (!text || text.length < 2) return text;

    let fixed = text;

    // 1. Fix missing "like" after contractions: "I'd to" → "I'd like to"
    fixed = fixed.replace(/\b(I'd|I would|he'd|she'd|they'd|we'd|you'd)\s+to\b/gi, '$1 like to');

    // 2. Fix missing "to" after common verbs: "I want go" → "I want to go"
    fixed = fixed.replace(/\b(want|need|have|got|going|trying|planning|hoping|expecting|intending|refusing|failing)\s+(go|see|be|do|get|make|take|come|know|find|give|tell|say|ask|use|try|leave|call|keep|let|begin|seem|help|show|hear|play|run|move|live|believe)\b/gi, '$1 to $2');

    // 3. Fix "going to to" → "going to" (double "to")
    fixed = fixed.replace(/\bgoing to to\b/gi, 'going to');

    // 4. Remove repeated words (stutters): "I I want", "the the cat"
    fixed = fixed.replace(/\b(\w+)\s+\1\b/gi, '$1');

    // === NORDIC LANGUAGE FIXES ===

    // Norwegian: Fix missing "å" in common infinitive constructions
    // "jeg vil gå" → "jeg vil å gå" is WRONG, but "skal til gå" → "skal til å gå" is right
    // Be conservative - only fix clear cases
    fixed = fixed.replace(/\b(liker|elsker|hater|prøver|forsøker|begynner|slutter|glemmer|husker)\s+(å\s+)?(\w+e)\b/gi, (match, verb, aa, infinitive) => {
        if (aa) return match; // Already has "å"
        return `${verb} å ${infinitive}`;
    });

    // Swedish: Fix missing "att" in common constructions
    fixed = fixed.replace(/\b(gillar|älskar|hatar|försöker|börjar|slutar|glömmer|minns)\s+(att\s+)?(\w+a)\b/gi, (match, verb, att, infinitive) => {
        if (att) return match; // Already has "att"
        return `${verb} att ${infinitive}`;
    });

    // Danish: Fix missing "at" in common constructions
    fixed = fixed.replace(/\b(kan lide|elsker|hader|prøver|begynder|stopper|glemmer|husker)\s+(at\s+)?(\w+e)\b/gi, (match, verb, at, infinitive) => {
        if (at) return match; // Already has "at"
        return `${verb} at ${infinitive}`;
    });

    // Norwegian/Swedish/Danish: Remove common Scandinavian hallucinations
    const nordicHallucinations = [
        /\s*(Takk for at du så på\.?|Tack för att du tittade\.?|Tak fordi du så med\.?)$/i,
        /\s*(Abonner på kanalen\.?|Prenumerera på kanalen\.?|Abonner på min kanal\.?)$/i,
    ];
    for (const pattern of nordicHallucinations) {
        fixed = fixed.replace(pattern, '');
    }

    // 5. Remove common Whisper hallucinations at the end
    const hallucinations = [
        /\s*(Thank you for watching\.?|Thanks for watching\.?|Subscribe to my channel\.?|Like and subscribe\.?|See you next time\.?|Bye\.?|Thank you\.?)$/i,
        /\s*\[Music\]$/i,
        /\s*\[Applause\]$/i,
        /\s*♪.*$/,
    ];
    for (const pattern of hallucinations) {
        fixed = fixed.replace(pattern, '');
    }

    // 6. Fix "gonna" → "going to" and "wanna" → "want to" (optional - some users prefer casual)
    // Commented out as this might not be desired:
    // fixed = fixed.replace(/\bgonna\b/gi, 'going to');
    // fixed = fixed.replace(/\bwanna\b/gi, 'want to');

    // 7. Ensure first letter is capitalized
    if (fixed.length > 0 && /[a-z]/.test(fixed[0])) {
        fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1);
    }

    // 8. Ensure text ends with punctuation (if it's a complete sentence)
    fixed = fixed.trim();
    if (fixed.length > 0 && !/[.!?]$/.test(fixed)) {
        // Only add period if it looks like a complete sentence (has a verb-like pattern)
        // Don't add if it's just a fragment or list
        const looksLikeSentence = /\b(is|are|was|were|have|has|had|do|does|did|will|would|could|should|can|may|might|must|shall|I|you|he|she|it|we|they)\b/i.test(fixed);
        if (looksLikeSentence && fixed.length > 10) {
            fixed += '.';
        }
    }

    return fixed;
}

// Format comma-separated lists as bullet points
// Triggered by preamble phrases like "here's a list", "the items are", etc.
function formatCommaSeparatedList(text: string): string {
    // Preamble patterns that introduce a list (case-insensitive)
    // Only match explicit list-introducing phrases to avoid false positives on casual speech.
    // Patterns like "i need" or "get/buy" are intentionally excluded — too broad.
    const listPreambles = [
        // English
        /here(?:'s| is) (?:a |my |the )?list[^:.\n]*[:.]\s*/i,
        /(?:the |my )?list (?:is|of)[^:.\n]*[:.]\s*/i,
        /(?:the |my )?items are[^:.\n]*[:.]\s*/i,
        /shopping list[^:.\n]*[:.]\s*/i,
        /to-?do list[^:.\n]*[:.]\s*/i,
        /grocery list[^:.\n]*[:.]\s*/i,
        /ingredients[^:.\n]*[:.]\s*/i,
        // Norwegian
        /her er (?:en |min )?liste[^:.\n]*[:.]\s*/i,
        /listen er[^:.\n]*[:.]\s*/i,
        /handleliste[^:.\n]*[:.]\s*/i,
        // Swedish
        /här är (?:en |min )?lista[^:.\n]*[:.]\s*/i,
        /listan är[^:.\n]*[:.]\s*/i,
        /inköpslista[^:.\n]*[:.]\s*/i,
        // Danish
        /her er (?:en |min )?liste[^:.\n]*[:.]\s*/i,
        /indkøbsliste[^:.\n]*[:.]\s*/i,
    ];

    for (const preamblePattern of listPreambles) {
        const match = text.match(preamblePattern);
        if (match && match.index !== undefined) {
            const preambleEnd = match.index + match[0].length;
            const preamble = text.substring(0, preambleEnd).trim();
            const remainder = text.substring(preambleEnd).trim();

            // Check if remainder looks like comma-separated items
            // Must have at least 2 commas (3+ items) or comma + "and"/"og"/"och"/"og"
            const hasMultipleCommas = (remainder.match(/,/g) || []).length >= 2;
            const hasCommaAnd = /,\s*(?:and|og|och|und|ja|og)\s+/i.test(remainder);

            if (hasMultipleCommas || hasCommaAnd) {
                // Split by comma and "and"/"og"/"och" etc.
                const items = remainder
                    .replace(/\s*(?:and|og|och|und|ja)\s+/gi, ', ')
                    .split(/\s*,\s*/)
                    .map(item => item.trim().replace(/[.!?]+$/, ''))
                    .filter(item => item.length > 0);

                if (items.length >= 2) {
                    // Validate items look like list items, not sentences:
                    // - Average item should be short (under 8 words)
                    // - Items shouldn't contain sentence-ending punctuation (. ! ?)
                    //   which indicates they're prose, not list items
                    const avgWords = items.reduce((sum, item) => sum + item.split(/\s+/).length, 0) / items.length;
                    const hasSentences = items.some(item => /[.!?]/.test(item));

                    if (avgWords > 8 || hasSentences) {
                        console.log('📋 Skipped list formatting — items look like sentences (avg words:', avgWords.toFixed(1), ', has sentences:', hasSentences, ')');
                    } else {
                        console.log('📋 Detected comma-separated list, formatting as bullets...');
                        // Format with bullet points
                        let result = preamble.replace(/[:.]\s*$/, '') + ':\n';
                        items.forEach(item => {
                            // Capitalize first letter
                            const capitalized = item.charAt(0).toUpperCase() + item.slice(1);
                            result += ` • ${capitalized}\n`;
                        });
                        return result.trim();
                    }
                }
            }
        }
    }

    return text;
}

// Format spoken lists as numbered lists
function formatListsInText(text: string): string {
    // Pattern to detect list items: "One, item content" or "First, item content" etc.
    // IMPORTANT: Requires punctuation (comma, colon, semicolon, period) after the ordinal
    // to avoid false positives like "to the" being detected as Norwegian/Danish "two"
    // Supports: English, Norwegian, Swedish, Danish, Finnish, Icelandic
    const listPattern = /\b(one|first|firstly|two|second|secondly|three|third|thirdly|four|fourth|fourthly|five|fifth|fifthly|six|sixth|seven|seventh|eight|eighth|nine|ninth|ten|tenth|number\s+\d+|point\s+\d+|en|ett|et|første|første|for det første|för det första|andre|andra|anden|andet|for det andre|för det andra|tre|tredje|for det tredje|fire|fjerde|for det fjerde|fem|femte|for det femte|seks|sex|sjette|sjätte|sju|sjö|syv|sjuende|sjunde|syvende|åtte|åtta|åttende|åttonde|otte|ottende|ni|nio|níu|niende|nionde|ti|tio|tíu|tiende|två|fyra|fjärde|för det fjärde|yksi|ensimmäinen|ensimmäiseksi|kaksi|toinen|toiseksi|kolme|kolmas|kolmanneksi|neljä|neljäs|neljänneksi|viisi|viides|viidenneksi|kuusi|kuudes|kuudenneksi|seitsemän|seitsemäs|kahdeksan|kahdeksas|yhdeksän|yhdeksäs|kymmenen|kymmenes|einn|ein|eitt|fyrst|fyrsta|tveir|tvær|tvö|annar|önnur|annað|þrír|þrjár|þrjú|þriðji|þriðja|fjórir|fjórar|fjögur|fjórði|fjórða|fimm|fimmti|fimmta|sjötti|sjötta|sjöundi|sjöunda|átta|áttundi|áttunda|níundi|níunda|tíundi|tíunda)[,:.;]\s+/gi;

    const matches = [...text.matchAll(listPattern)];

    // Need at least 3 sequential items to be considered a list
    // (2 is too easy to trigger on casual speech with common ordinal words)
    if (matches.length < 3) return text;

    // Check if items are in sequence (1, 2, 3... not random numbers)
    const detectedNumbers: number[] = [];
    for (const match of matches) {
        const ordinal = match[1].toLowerCase().replace(/\s+/g, ' ');
        let num = ORDINAL_WORDS[ordinal];
        if (!num) {
            // Try to extract number from "number 3" or "point 2"
            const numMatch = ordinal.match(/\d+/);
            if (numMatch) num = parseInt(numMatch[0]);
        }
        if (num) detectedNumbers.push(num);
    }

    // Check if it looks like a sequential list (at least 3 items starting from 1 or 2)
    if (detectedNumbers.length < 3) return text;
    const sortedNums = [...new Set(detectedNumbers)].sort((a, b) => a - b);
    const isSequential = sortedNums[0] <= 2 && sortedNums.every((n, i) => i === 0 || n === sortedNums[i - 1] + 1 || n === sortedNums[i - 1]);
    if (!isSequential) return text;

    console.log('📋 Detected list pattern, formatting...');

    // Extract preamble (text before first list item)
    const firstMatchIndex = matches[0].index!;
    const preamble = text.substring(0, firstMatchIndex).trim();

    // Extract items
    const items: { num: number; content: string }[] = [];

    for (let i = 0; i < matches.length; i++) {
        const match = matches[i];
        const ordinal = match[1].toLowerCase().replace(/\s+/g, ' ');
        let num = ORDINAL_WORDS[ordinal];
        if (!num) {
            const numMatch = ordinal.match(/\d+/);
            if (numMatch) num = parseInt(numMatch[0]);
        }
        if (!num) continue;

        const startContent = match.index! + match[0].length;
        const endContent = matches[i + 1]?.index || text.length;
        let content = text.substring(startContent, endContent).trim();

        // Remove trailing punctuation that might be list separators
        content = content.replace(/[.,;:]+$/, '').trim();

        if (content) {
            items.push({ num, content: capitalizeFirst(content) });
        }
    }

    if (items.length < 3) return text; // Didn't extract enough items

    // Build formatted output
    let result = preamble ? preamble + '\n' : '';
    items.forEach(item => {
        result += `${item.num}. ${item.content}\n`;
    });

    return result.trim();
}

function MainTabs() {
    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: '#FFFFFF',
                    borderTopWidth: 1,
                    borderTopColor: '#E5E5E5',
                    paddingTop: 8,
                    paddingBottom: 28,
                    height: 84,
                },
                tabBarActiveTintColor: '#9966FF',
                tabBarInactiveTintColor: '#999999',
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '600',
                    marginTop: 4,
                },
            }}
        >
            <Tab.Screen
                name="Home"
                component={HomeScreen}
                options={{
                    tabBarIcon: ({ color, size }) => (
                        <Text style={{ fontSize: 24 }}>🏠</Text>
                    ),
                }}
            />
            <Tab.Screen
                name="Modes"
                component={ModesScreen}
                options={{
                    tabBarIcon: ({ color, size }) => (
                        <Text style={{ fontSize: 24 }}>✨</Text>
                    ),
                }}
            />
            <Tab.Screen
                name="Dictionary"
                component={DictionaryScreen}
                options={{
                    tabBarIcon: ({ color, size }) => (
                        <Text style={{ fontSize: 24 }}>📖</Text>
                    ),
                }}
            />
            <Tab.Screen
                name="Snippets"
                component={SnippetsScreen}
                options={{
                    tabBarIcon: ({ color, size }) => (
                        <Text style={{ fontSize: 24 }}>✂️</Text>
                    ),
                }}
            />
            <Tab.Screen
                name="Settings"
                component={SettingsScreen}
                options={{
                    tabBarIcon: ({ color, size }) => (
                        <Text style={{ fontSize: 24 }}>⚙️</Text>
                    ),
                }}
            />
        </Tab.Navigator>
    );
}

function AppContent() {
    const { settings, isLoading, subscription } = useApp();
    const [showRecordScreen, setShowRecordScreen] = useState(false);
    const [showActivationScreen, setShowActivationScreen] = useState(false);
    const [recordMode, setRecordMode] = useState<'start' | 'stop' | 'cancel'>('start');
    const [hasSeenTrialOffer, setHasSeenTrialOffer] = useState<boolean | null>(null);

    // Upgrade modal state
    const [showUpgradeModal, setShowUpgradeModal] = useState(false);
    const [upgradeModalVariant, setUpgradeModalVariant] = useState<UpgradeModalVariant>('time_saved');
    const [lastTranscriptionWordCount, setLastTranscriptionWordCount] = useState(0);
    const transcriptionCountRef = useRef(0);

    // Handler for upgrade button - must be defined before any early returns
    const handleUpgradePress = useCallback(() => {
        setShowUpgradeModal(false);
        // Navigate to Plans screen
        setTimeout(() => {
            navigationRef.current?.navigate('Plans');
        }, 300);
    }, []);

    // Check if user has seen trial offer
    useEffect(() => {
        const checkTrialOfferSeen = async () => {
            const seen = await SharedDefaults.getValue('aivoHasSeenTrialOffer');
            setHasSeenTrialOffer(seen === true || seen === 'true');
        };
        checkTrialOfferSeen();
    }, []);

    const handleTrialOfferDismiss = async () => {
        await SharedDefaults.setValue('aivoHasSeenTrialOffer', true);
        setHasSeenTrialOffer(true);
    };

    useEffect(() => {
        // Initialize first use date if not set
        initializeStats();

        // Clear stale session state on app launch (in case app was killed)
        // ChatGPT fix: Check heartbeat freshness before clearing to avoid killing live sessions
        const clearStaleState = async () => {
            console.log('🧹 Checking session state on launch...');

            // Check if there's a fresh heartbeat (session might still be alive)
            const heartbeat = await SharedDefaults.getValue('aivoHeartbeat');
            const heartbeatAge = heartbeat ? Date.now() - heartbeat : Infinity;
            const isRecording = await BackgroundAudioRecorder.isRecording();

            // Only clear if heartbeat is stale (>10s) AND native recorder isn't running
            if (heartbeatAge > 10000 && !isRecording) {
                console.log(`🧹 Heartbeat stale (${Math.round(heartbeatAge / 1000)}s), clearing session state...`);
                await SharedDefaults.setValue('aivoSessionActive', false);
                await SharedDefaults.setValue('aivoMicEnabled', false);
                await SharedDefaults.setValue('aivoIsRecording', false);
                await SharedDefaults.setValue('aivoHasTranscribed', false);
                await SharedDefaults.removeValue('aivoTranscription');
                await SharedDefaults.removeValue('aivoAction');
                isSessionActive = false;
                await LiveActivity.end();
            } else {
                console.log(`🧹 Session appears active (heartbeat ${Math.round(heartbeatAge / 1000)}s old, isRecording=${isRecording}) - not clearing`);
                // Sync local state with shared state
                const sessionActive = await SharedDefaults.getValue('aivoSessionActive');
                isSessionActive = sessionActive === true;
            }
        };
        clearStaleState();

        const handleDeepLink = (event: { url: string }) => {
            console.log('🔗 Deep link received:', event.url);
            handleURL(event.url);
        };

        const getInitialURL = async () => {
            const initialURL = await Linking.getInitialURL();
            console.log('🔗 Checking initial URL...');
            if (initialURL) {
                console.log('🔗 Initial URL found:', initialURL);
                handleURL(initialURL);
            } else {
                console.log('🔗 No initial URL');
                // Check for pending record flag (set by keyboard when URL opening fails)
                await checkPendingRecord();
            }
        };

        // Check for pending record when app comes to foreground
        const handleAppStateChange = async (nextAppState: AppStateStatus) => {
            console.log('📱 App state changed to:', nextAppState);

            // Track background state for polling throttling
            isAppInBackground = nextAppState !== 'active';
            console.log(`📱 isAppInBackground: ${isAppInBackground}`);

            if (nextAppState === 'active') {
                // Check for pending record flag when app becomes active
                await checkPendingRecord();
                // Process any queued failed transcriptions
                processTranscriptionQueue();
            }
        };

        const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
        const subscription = Linking.addEventListener('url', handleDeepLink);
        getInitialURL();

        // Subscribe to native transcription events (INFORMATIONAL ONLY)
        // Native now handles transcription directly via NativeTranscriptionClient
        // This event is just for logging/UI updates - JS does NOT transcribe anymore
        const transcribeSubscription = BackgroundAudioRecorder.onTranscribeRequested(
            async (request) => {
                console.log('📝 [Informational] Native transcription started:', request.actionId);
                // Native handles everything - we just log here for debugging
                // Stats/history will be updated when we read aivoTranscription later
            }
        );

        return () => {
            subscription.remove();
            appStateSubscription.remove();
            transcribeSubscription?.remove();
        };
    }, []);

    const processTranscriptionQueue = async () => {
        try {
            const queueJson = await SharedDefaults.getValue('aivoTranscriptionQueue');
            if (!queueJson) return;
            const queue = JSON.parse(queueJson) as Array<{ uri: string; language: string; languages: string; timestamp: number }>;
            if (queue.length === 0) return;

            console.log(`🔄 Processing ${queue.length} queued transcription(s)...`);
            const remaining = [...queue];

            for (let i = 0; i < queue.length; i++) {
                const item = queue[i];
                // Skip recordings older than 1 hour (audio file likely cleaned up)
                if (Date.now() - item.timestamp > 3600000) {
                    console.log(`🔄 Skipping stale queued recording from ${Math.round((Date.now() - item.timestamp) / 60000)}m ago`);
                    remaining.splice(remaining.indexOf(item), 1);
                    continue;
                }
                try {
                    const promptHint = await getLearnedWordsPrompt();
                    let text = await transcribeAudio(item.uri, item.language, item.languages, promptHint);
                    if (text) {
                        console.log(`🔄 Queue item ${i + 1} transcribed:`, text.substring(0, 50));
                        // Fix common Whisper grammar errors
                        text = fixWhisperGrammarErrors(text);
                        // Apply list formatting if enabled (default: true)
                        const formatListsSetting = await SharedDefaults.getValue('aivoFormatLists');
                        if (formatListsSetting !== 'false') {
                            const ordinalFormatted = formatListsInText(text);
                            if (ordinalFormatted !== text) {
                                text = ordinalFormatted;
                            } else {
                                text = formatCommaSeparatedList(text);
                            }
                        }
                        // Insert via SharedDefaults so keyboard can paste it
                        await SharedDefaults.setValue('aivoTranscription', text);
                        await saveToHistory(text);
                    }
                    remaining.splice(remaining.indexOf(item), 1);
                } catch (err) {
                    console.error(`🔄 Queue item ${i + 1} still failing, keeping in queue`);
                    break; // Stop processing — network likely still down
                }
            }

            await SharedDefaults.setValue('aivoTranscriptionQueue', JSON.stringify(remaining));
            if (remaining.length < queue.length) {
                console.log(`🔄 Processed ${queue.length - remaining.length} queued item(s), ${remaining.length} remaining`);
            }
        } catch (err) {
            console.error('Queue processing error:', err);
        }
    };

    const initializeStats = async () => {
        // Set first use date if not already set
        const firstUseDate = await SharedDefaults.getValue('aivoFirstUseDate');
        if (!firstUseDate) {
            await SharedDefaults.setValue('aivoFirstUseDate', Date.now());
            console.log('📊 Set first use date');
        }
    };

    const checkPendingRecord = async () => {
        try {
            const pendingRecord = await SharedDefaults.getValue('aivoPendingRecord');
            const pendingTime = await SharedDefaults.getValue('aivoPendingRecordTime');

            console.log('🔍 Checking pending record:', pendingRecord, 'time:', pendingTime);

            if (pendingRecord === true && pendingTime) {
                // Check if the pending request is recent (within last 30 seconds)
                const now = Date.now() / 1000;
                const timeSince = now - pendingTime;

                console.log('⏱️ Pending record age:', timeSince, 'seconds');

                if (timeSince < 30) {
                    console.log('🎤 Found recent pending record request! Starting recording...');

                    // Clear the pending flag
                    await SharedDefaults.removeValue('aivoPendingRecord');
                    await SharedDefaults.removeValue('aivoPendingRecordTime');

                    // ALWAYS show record screen when Start Flow is tapped
                    console.log('🎤 Showing record screen (isSessionActive:', isSessionActive, ')');
                    setRecordMode('start');
                    setShowRecordScreen(true);
                    setShowActivationScreen(false);
                } else {
                    console.log('⏱️ Pending record too old, ignoring');
                    // Clear stale pending flag
                    await SharedDefaults.removeValue('aivoPendingRecord');
                    await SharedDefaults.removeValue('aivoPendingRecordTime');
                }
            }
        } catch (err) {
            console.error('Error checking pending record:', err);
        }
    };

    const handleURL = async (url: string) => {
        console.log('📱 Handling URL:', url);

        if (url.includes('aivo://stop') || url.includes('/stop')) {
            console.log('⏹️ Stop recording requested');
            await stopAndTranscribe();
        } else if (url.includes('aivo://cancel') || url.includes('/cancel')) {
            console.log('❌ Cancel recording requested');
            await cancelRecording();
        } else if (url.includes('aivo://record') || url.includes('/record')) {
            console.log('🎤 Start recording requested');
            // ALWAYS show record screen when Start Flow is tapped
            // This ensures user sees the recording UI every time
            console.log('🎤 Showing record screen (isSessionActive:', isSessionActive, ')');
            setRecordMode('start');
            setShowRecordScreen(true);
            setShowActivationScreen(false);
        } else if (url.includes('aivo://activate') || url.includes('/activate')) {
            console.log('✨ Opening activation screen');
            setShowActivationScreen(true);
            setShowRecordScreen(false);
        } else if (url.includes('aivo://referral') || url.includes('/referral')) {
            console.log('🎁 Opening referral screen');
            setShowRecordScreen(false);
            setShowActivationScreen(false);
            setTimeout(() => {
                navigationRef.current?.navigate('Referral');
            }, 100);
        } else if (url.includes('aivo://settings') || url.includes('/settings')) {
            console.log('⚙️ Opening settings screen');
            setShowRecordScreen(false);
            setShowActivationScreen(false);
            // Navigate to Settings tab
            setTimeout(() => {
                navigationRef.current?.navigate('Settings');
            }, 100);
        } else if (url.includes('aivo://session-started') || url.includes('/session-started')) {
            // HomeScreen mic toggle started a recording session
            // Pick up the recording path and start action polling without showing RecordScreen
            console.log('🎤 Session started from HomeScreen toggle');
            const recordingPath = await SharedDefaults.getValue('aivoRecordingPath');
            if (recordingPath) {
                globalRecordingPath = recordingPath;
                recordingStartTime = Date.now();
                peakAudioLevel = 0;
                lastActivityTime = Date.now();
                isSessionActive = true;

                // Clear stale action from previous session
                await SharedDefaults.removeValue('aivoAction');

                // Start polling for actions from keyboard
                startActionPolling();

                console.log('🎤 Session picked up from toggle, path:', recordingPath);
            } else {
                console.error('🎤 session-started but no recording path found');
            }
        }
    };

    const updateStats = async (text: string, durationMs: number) => {
        try {
            // Count words in transcription
            const wordCount = text.trim().split(/\s+/).filter(w => w.length > 0).length;

            // Get current total word count
            const currentTotal = (await SharedDefaults.getValue('aivoTotalWords')) || 0;
            const newTotal = currentTotal + wordCount;
            await SharedDefaults.setValue('aivoTotalWords', newTotal);

            // Calculate WPM for this session
            const durationMinutes = durationMs / 60000;
            const sessionWpm = durationMinutes > 0 ? Math.round(wordCount / durationMinutes) : 0;

            // Update average WPM (running average)
            const totalSessions = (await SharedDefaults.getValue('aivoTotalSessions')) || 0;
            const currentAvgWpm = (await SharedDefaults.getValue('aivoAverageWpm')) || 0;

            const newTotalSessions = totalSessions + 1;
            const newAvgWpm = Math.round(
                (currentAvgWpm * totalSessions + sessionWpm) / newTotalSessions
            );

            await SharedDefaults.setValue('aivoTotalSessions', newTotalSessions);
            await SharedDefaults.setValue('aivoAverageWpm', newAvgWpm);

            console.log(`📊 Stats updated: +${wordCount} words (total: ${newTotal}), session WPM: ${sessionWpm}, avg WPM: ${newAvgWpm}`);
        } catch (err) {
            console.error('📊 Stats update error:', err);
        }
    };

    const saveToHistory = async (text: string) => {
        try {
            // Check if privacy mode is enabled - skip saving if it is
            const privacyMode = await SharedDefaults.getValue('aivoPrivacyMode');
            if (privacyMode === true) {
                console.log('📜 Privacy mode enabled - skipping history save');
                return;
            }

            // Get existing history
            const historyJson = await SharedDefaults.getValue('aivoTranscriptionHistory');
            const history = historyJson ? JSON.parse(historyJson) : [];

            // Count words
            const wordCount = text.trim().split(/\s+/).filter(w => w.length > 0).length;

            // Add new entry
            const entry = {
                id: Date.now().toString(),
                text: text,
                timestamp: Date.now(),
                wordCount: wordCount,
            };

            history.push(entry);

            // Keep only last 100 entries to avoid storage bloat
            const trimmedHistory = history.slice(-100);

            // Save back
            await SharedDefaults.setValue('aivoTranscriptionHistory', JSON.stringify(trimmedHistory));
            console.log('📜 Saved transcription to history');
        } catch (err) {
            console.error('📜 Failed to save to history:', err);
        }
    };

    // NOTE: transcribeFromNativeAction removed - native now handles transcription
    // directly via NativeTranscriptionClient. JS no longer does transcription.
    // The onTranscribeRequested event is now informational only.

    const stopAndTranscribe = async () => {
        const t0 = Date.now();
        const elapsed = (label: string) => console.log(`⏱️ ${label}: ${Date.now() - t0}ms`);

        // DON'T stop action polling - keep it running for future actions

        // Check if native recorder is recording
        const isRecording = await BackgroundAudioRecorder.isRecording();
        if (!isRecording && !globalRecordingPath) {
            console.log('⚠️ No active recording to stop');
            return;
        }

        // Calculate recording duration
        const recordingDuration = recordingStartTime ? Date.now() - recordingStartTime : 0;

        try {
            elapsed('Start stopAndTranscribe');
            console.log('⏹️ Stopping recording segment for transcription...');

            // Use ATOMIC segment rotation - this finishes the current recording and
            // immediately starts a new one in a single native call with ZERO gap.
            // This is critical for background survival - iOS kills apps that stop recording.
            const result = await BackgroundAudioRecorder.finishSegmentAndContinue();
            elapsed('Finish segment and continue (atomic)');

            // Use the path from result, or fall back to stored path
            const uri = result.path || globalRecordingPath;

            console.log('📁 Old recording URI:', uri);

            // Read settings in parallel
            console.log('🎤 Reading settings...');
            const [savedPrimaryLang, savedSelectedLangs, quotaOk, baseCleanupEnabled, smartFormatting, selectedModeId, customModesJson, dictionaryJson, snippetsJson, formatListsSetting, inputContext] = await Promise.all([
                SharedDefaults.getValue('aivoPrimaryLanguage'),
                SharedDefaults.getValue('aivoSelectedLanguages'),
                hasQuotaRemaining(),
                SharedDefaults.getValue('aivoBaseCleanup'),
                SharedDefaults.getValue('aivoSmartFormatting'),
                SharedDefaults.getValue('aivoSelectedMode'),
                SharedDefaults.getValue('aivoCustomModes'),
                SharedDefaults.getValue('aivoDictionary'),
                SharedDefaults.getValue('aivoSnippets'),
                SharedDefaults.getValue('aivoFormatLists'),
                SharedDefaults.getValue('aivoInputContext'),
            ]);

            // Save the peak from the recording we just stopped BEFORE resetting
            const recordedPeakLevel = peakAudioLevel;

            // The new recording was already started atomically by finishSegmentAndContinue
            if (result.success && result.newPath) {
                globalRecordingPath = result.newPath;
                recordingStartTime = Date.now();
                peakAudioLevel = 0; // Reset peak for new recording segment
                console.log('🎤 ✅ New recording already started (atomic) at:', result.newPath);
            } else if (result.success) {
                // Fallback: finishSegmentAndContinue succeeded but didn't return newPath
                // This shouldn't happen, but handle it gracefully
                console.log('🎤 ⚠️ Atomic transition succeeded but no newPath returned');
                globalRecordingPath = null;
                recordingStartTime = null;
            } else {
                // finishSegmentAndContinue failed - try to recover with startRecording
                console.error('🎤 ❌ Atomic transition failed, attempting recovery...');
                try {
                    const recoveryResult = await BackgroundAudioRecorder.startRecording();
                    if (recoveryResult.success && recoveryResult.path) {
                        globalRecordingPath = recoveryResult.path;
                        recordingStartTime = Date.now();
                        peakAudioLevel = 0;
                        console.log('🎤 ✅ Recovery recording started at:', recoveryResult.path);
                    } else {
                        console.error('🎤 ❌ Recovery also failed');
                        globalRecordingPath = null;
                        recordingStartTime = null;
                    }
                } catch (recoveryErr) {
                    console.error('🎤 ❌ Recovery exception:', recoveryErr);
                    globalRecordingPath = null;
                    recordingStartTime = null;
                }
            }

            // Mark that we're NOT actively collecting audio for transcription
            // (fire-and-forget — don't await, it's not blocking)
            SharedDefaults.setValue('aivoIsRecording', false);

            // Keep session active so user can start new recording without opening app
            isSessionActive = true;

            if (uri) {
                const primaryLang: Language = savedPrimaryLang || settings.primaryLanguage || 'no';
                const whisperCode = LANGUAGES[primaryLang]?.whisperCode || primaryLang;

                const selectedLangsList: Language[] = savedSelectedLangs
                    ? JSON.parse(savedSelectedLangs)
                    : settings.selectedLanguages || ['no', 'sv', 'da', 'fi', 'en'];
                const selectedLangs = selectedLangsList.map(
                    (l: Language) => LANGUAGES[l]?.whisperCode || l
                ).join(',');

                // Only lock Whisper to a specific language when user has a single language selected.
                // With multiple languages, let Whisper auto-detect so it correctly handles
                // when the user switches between languages (e.g. Norwegian → English).
                const languageHint = selectedLangsList.length === 1 ? whisperCode : '';

                if (!quotaOk) {
                    console.log('⚠️ Weekly word limit reached - skipping transcription');
                    await SharedDefaults.setValue('aivoTranscription', '[Weekly limit reached — upgrade to Aivo Pro for unlimited words]');
                    setShowRecordScreen(false);
                    // Show upgrade modal for limit reached
                    setTimeout(() => {
                        setUpgradeModalVariant('limit_reached');
                        setShowUpgradeModal(true);
                    }, 500);
                    return;
                }

                elapsed('Pre-transcribe setup (parallel)');

                // Silence gate: skip Whisper if no meaningful audio was detected.
                // Peak levels ~0.17-0.22 are ambient silence/noise floor.
                // Anything below 0.25 means the user didn't speak.
                const SILENCE_THRESHOLD = 0.25;
                if (recordedPeakLevel < SILENCE_THRESHOLD) {
                    console.log(`🔇 Silent recording detected (peak: ${recordedPeakLevel.toFixed(3)}) — skipping transcription`);
                    await SharedDefaults.setValue('aivoTranscription', '');
                    setShowRecordScreen(false);
                    return;
                }

                console.log(`📤 Sending segment to backend (peak: ${recordedPeakLevel.toFixed(3)}, language:`, languageHint || 'auto-detect', 'all:', selectedLangs, ')...');

                // Get learned words for prompt hint (improves transcription of user-specific vocabulary)
                const promptHint = await getLearnedWordsPrompt();
                if (promptHint) {
                    console.log(`📚 Using learned words prompt: ${promptHint}`);
                }

                // Transcribe with retry (up to 2 retries on network failure)
                let text = '';
                let lastError: Error | null = null;
                for (let attempt = 0; attempt < 3; attempt++) {
                    try {
                        if (attempt > 0) {
                            const delay = attempt * 1000; // 1s, 2s backoff
                            console.log(`🔄 Retry attempt ${attempt} after ${delay}ms...`);
                            await new Promise(r => setTimeout(r, delay));
                        }
                        text = await transcribeAudio(uri, languageHint, selectedLangs, promptHint);
                        lastError = null;
                        break;
                    } catch (err: any) {
                        lastError = err;
                        console.error(`📤 Transcription attempt ${attempt + 1} failed:`, err.message);
                    }
                }
                if (lastError) {
                    // All retries failed — save recording for later
                    console.error('📤 All transcription attempts failed, queuing for later');
                    try {
                        const queueJson = await SharedDefaults.getValue('aivoTranscriptionQueue') || '[]';
                        const queue = JSON.parse(queueJson) as Array<{ uri: string; language: string; languages: string; timestamp: number }>;
                        queue.push({ uri, language: whisperCode, languages: selectedLangs, timestamp: Date.now() });
                        // Keep max 5 queued recordings
                        const trimmed = queue.slice(-5);
                        await SharedDefaults.setValue('aivoTranscriptionQueue', JSON.stringify(trimmed));
                        console.log(`📦 Queued recording for retry (${trimmed.length} in queue)`);
                    } catch (qErr) {
                        console.error('Failed to queue recording:', qErr);
                    }
                    setShowRecordScreen(false);
                    return;
                }
                elapsed('Whisper transcription (network + API)');

                console.log('✅ Raw Transcription:', text);

                // Filter known Whisper hallucinations (phantom output from silence)
                const WHISPER_HALLUCINATIONS = [
                    'thank you for watching',
                    'thanks for watching',
                    'thank you for listening',
                    'thanks for listening',
                    'please subscribe',
                    'subscribe to my channel',
                    'like and subscribe',
                    'see you next time',
                    'see you in the next video',
                    'bye bye',
                    'bye',
                    'you',
                    'the end',
                    'sottotitoli creati dalla comunità amara.org',
                    'sottotitoli di amara.org',
                    'sous-titres réalisés para la communauté d\'amara.org',
                    'amara.org',
                    'sil',
                    'silence',
                    '.',
                    '...',
                    ',',
                ];
                const normalizedText = text.trim().toLowerCase().replace(/[.!?,]+$/, '').trim();
                if (WHISPER_HALLUCINATIONS.includes(normalizedText)) {
                    console.log('🚫 Filtered Whisper hallucination:', text);
                    text = '';
                }

                if (text) {
                    // Step 0: Fix common Whisper grammar errors (missing words, stutters, etc.)
                    const originalText = text;
                    text = fixWhisperGrammarErrors(text);
                    if (text !== originalText) {
                        console.log('🔧 Fixed Whisper grammar errors');
                    }

                    // Step 1: Base cleanup (remove filler words, fix capitalization)
                    // This runs on ALL transcriptions unless disabled
                    const isBaseCleanupEnabled = baseCleanupEnabled !== false; // Default to true if not set

                    if (isBaseCleanupEnabled) {
                        // Pass selected languages so cleanup only applies relevant rules
                        const cleanupLangs = [primaryLang, ...selectedLangsList.filter(l => l !== primaryLang)];
                        console.log('🧹 Running base cleanup (languages:', cleanupLangs.join(','), ')...');
                        const cleanedText = cleanupTranscription(text, cleanupLangs);
                        elapsed('Base cleanup');
                        console.log('🧹 Cleaned text:', cleanedText);
                        text = cleanedText;
                    } else {
                        console.log('🧹 Base cleanup disabled - using raw transcription');
                    }

                    // Step 2: Mode-specific processing (if not Accurate mode)
                    const isSmartFormattingEnabled = smartFormatting !== false; // Default to true if not set
                    const modeId = selectedModeId || 'accurate';
                    console.log('📋 Selected mode:', modeId, 'Smart formatting:', isSmartFormattingEnabled);

                    // Find the mode's system prompt (settings were pre-fetched above)
                    let systemPrompt = '';
                    const builtInMode = DEFAULT_MODES.find(m => m.id === modeId);

                    if (builtInMode) {
                        systemPrompt = builtInMode.systemPrompt;
                    } else if (customModesJson) {
                        const customModes: Mode[] = JSON.parse(customModesJson);
                        const customMode = customModes.find(m => m.id === modeId);
                        if (customMode) {
                            systemPrompt = customMode.systemPrompt;
                        }
                    }

                    // Process with OpenAI if there's a system prompt (not Accurate mode)
                    // But only if smart formatting is enabled
                    if (systemPrompt && isSmartFormattingEnabled) {
                        // Add language hint to system prompt
                        const langName = LANGUAGES[primaryLang]?.name || 'Norwegian';
                        const langHint = `\n\nIMPORTANT: The user's primary language is ${langName}. Respond in ${langName} unless the input is clearly in another language.`;

                        // Add dictionary context if user has custom words (pre-fetched above)
                        const dictionaryHint = buildDictionaryContext(dictionaryJson);

                        const enhancedPrompt = systemPrompt + langHint + dictionaryHint;

                        console.log('🤖 Processing with OpenAI (language:', langName, ')...');
                        const processedText = await processWithGemini(text, enhancedPrompt);
                        elapsed('Mode processing (network + API)');
                        console.log('🤖 Processed text:', processedText);
                        text = processedText;
                    } else if (systemPrompt && !isSmartFormattingEnabled) {
                        console.log('🤖 Smart formatting disabled - skipping processing');
                    }

                    // Step 3: Snippet expansion (replace trigger phrases with saved text)
                    if (snippetsJson) {
                        try {
                            const snippets = JSON.parse(snippetsJson) as Array<{ trigger: string; expansion: string }>;
                            for (const s of snippets) {
                                const escaped = s.trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                                const regex = new RegExp(escaped, 'gi');
                                text = text.replace(regex, s.expansion);
                            }
                        } catch (e) {
                            console.error('Snippet expansion error:', e);
                        }
                    }

                    // Step 4: List formatting (convert "one... two... three..." to numbered lists)
                    // Enabled by default (formatListsSetting !== 'false')
                    // But skip for search context (single-line input fields)
                    const context = inputContext || 'notes';
                    console.log('📋 Input context:', context);

                    if (formatListsSetting !== 'false' && context !== 'search') {
                        // Try ordinal-based list formatting first (one, two, three...)
                        let formattedText = formatListsInText(text);
                        if (formattedText !== text) {
                            console.log('📋 Formatted as numbered list (context:', context, ')');
                            text = formattedText;
                        } else {
                            // Try comma-separated list formatting (here's a list: X, Y, Z)
                            formattedText = formatCommaSeparatedList(text);
                            if (formattedText !== text) {
                                console.log('📋 Formatted as bullet list (context:', context, ')');
                                text = formattedText;
                            }
                        }
                    } else if (context === 'search') {
                        // For search fields, ensure single line (remove any newlines)
                        text = text.replace(/\n/g, ' ').trim();
                        console.log('📋 Search context - keeping single line');
                    }

                    // Write to shared UserDefaults - keyboard will read this
                    const success = await SharedDefaults.setValue('aivoTranscription', text);
                    elapsed('TOTAL — text ready in SharedDefaults');
                    console.log('📝 Wrote transcription to shared defaults:', success ? 'success' : 'failed');

                    // Fire-and-forget: stats, quota, history in parallel (don't block UI)
                    const wordCount = text.trim().split(/\s+/).filter(w => w.length > 0).length;
                    Promise.all([
                        updateStats(text, recordingDuration),
                        addWordsToUsage(wordCount),
                        saveToHistory(text),
                    ]).catch(err => console.error('Post-transcription update error:', err));

                    // Show upgrade modal for free users
                    if (!subscription.isPro) {
                        transcriptionCountRef.current += 1;
                        setLastTranscriptionWordCount(wordCount);

                        // Check if user is approaching limit (80%+)
                        const quotaUsed = await SharedDefaults.getValue('aivoWeeklyWordsUsed') || 0;
                        const quotaLimit = 1000; // Free tier limit
                        const usagePercent = quotaUsed / quotaLimit;

                        if (usagePercent >= 0.8 && usagePercent < 1) {
                            // Show limit warning when approaching 80%
                            setTimeout(() => {
                                setUpgradeModalVariant('limit_warning');
                                setShowUpgradeModal(true);
                            }, 1500);
                        } else if (transcriptionCountRef.current % 5 === 0) {
                            // Show time saved modal every 5th transcription
                            setTimeout(() => {
                                setUpgradeModalVariant('time_saved');
                                setShowUpgradeModal(true);
                            }, 1500);
                        }
                    }
                }

                // Hide record screen if it was showing
                setShowRecordScreen(false);
            }

        } catch (err) {
            console.error('Stop/transcribe error:', err);
            setShowRecordScreen(false);
        }
    };

    const cancelRecording = async () => {
        console.log('❌ Cancelling recording and cleaning up session...');

        // Stop action polling
        stopActionPolling();

        try {
            // Fully cleanup the audio session
            await BackgroundAudioRecorder.cleanupSession();
        } catch (e) {
            // Ignore errors during cancel
        }

        globalRecordingPath = null;
        recordingStartTime = null;
        isSessionActive = false;
        setShowRecordScreen(false);

        // Clear session flags so next Start Flow opens the app fresh
        await SharedDefaults.setValue('aivoSessionActive', false);
        await SharedDefaults.setValue('aivoIsRecording', false);
        await SharedDefaults.setValue('aivoMicEnabled', false);
        await SharedDefaults.setValue('aivoHasTranscribed', false); // Reset for next session

        // End Live Activity
        await LiveActivity.end();

        console.log('❌ Recording fully cancelled, session deactivated');
    };

    const handleRecordingStarted = async (path: string) => {
        globalRecordingPath = path;
        recordingStartTime = Date.now();
        peakAudioLevel = 0; // Reset peak for new recording segment
        lastActivityTime = Date.now(); // Track activity for auto-disable
        isSessionActive = true;
        console.log('🎤 Recording path saved to global state:', path);
        console.log('🎤 Recording start time:', recordingStartTime);

        // Enable keep-alive watchdog - this proactively checks every 10s if recording is active
        // and restarts it if needed, keeping the mic alive in background
        await BackgroundAudioRecorder.setKeepAliveEnabled(true);

        // Clear any stale action from previous session before starting to poll
        await SharedDefaults.removeValue('aivoAction');
        console.log('🧹 Cleared stale action');

        // Reset hasTranscribed flag for fresh session
        // This ensures keyboard shows waveform view when user returns
        await SharedDefaults.setValue('aivoHasTranscribed', false);
        console.log('🧹 Reset hasTranscribed flag for new session');

        // Mark session as active with timestamp so keyboard can send actions without opening app
        await SharedDefaults.setValue('aivoSessionActive', true);
        await SharedDefaults.setValue('aivoSessionTimestamp', Date.now());
        console.log('🎤 Marked session as active for keyboard');

        // Ensure recording flag is set so keyboard shows proper UI
        await SharedDefaults.setValue('aivoIsRecording', true);
        await SharedDefaults.setValue('aivoMicEnabled', true);
        console.log('🎤 Set aivoIsRecording and aivoMicEnabled to true');

        // Start polling for stop/cancel/start actions from keyboard
        startActionPolling();

        // Start Live Activity on lock screen
        LiveActivity.start(Date.now().toString());

        // Auto-dismiss record screen after showing it for at least 3 seconds
        // This gives the user time to see "Swipe to return" before the screen goes away
        // The auto-return in RecordScreen will try to bounce the user back to the source app
        setTimeout(() => {
            console.log('📱 Auto-dismissing record screen');
            setShowRecordScreen(false);
        }, 3000);
    };

    const startActionPolling = () => {
        // GUARD: Prevent multiple polling loops from starting
        if (isPollingActive) {
            console.log('🔄 Polling already active, skipping duplicate start');
            return;
        }

        // Clear any existing timeout just in case
        if (actionPollInterval) {
            clearTimeout(actionPollInterval);
            actionPollInterval = null;
        }

        isPollingActive = true;
        console.log('🔄 Starting action polling (optimized for background)...');

        // Polling intervals
        // Foreground: 250ms for responsive waveform
        // Background: 5000ms - CRITICAL: iOS kills apps using >48s CPU per 60s
        // Previous 3000ms was STILL causing CPU limit violations (app killed at ~50s)
        // Heartbeat staleness is 10s, so 5s polling gives us 2 updates per window
        const FOREGROUND_POLL_INTERVAL = 250;
        const BACKGROUND_POLL_INTERVAL = 5000;
        // Error backoff intervals
        const FOREGROUND_ERROR_INTERVAL = 750;
        const BACKGROUND_ERROR_INTERVAL = 3000;

        // Counter for throttling expensive operations in background
        let bgPollCounter = 0;

        // Helper to schedule next poll - always clears before setting to prevent duplicates
        const scheduleNext = (ms: number) => {
            if (!isPollingActive) return;
            if (actionPollInterval) clearTimeout(actionPollInterval);
            actionPollInterval = setTimeout(doPoll, ms);
        };

        const doPoll = async () => {
            // Safety check: stop if polling was disabled
            if (!isPollingActive) return;

            const isBg = isAppInBackground;
            const pollInterval = isBg ? BACKGROUND_POLL_INTERVAL : FOREGROUND_POLL_INTERVAL;
            if (isBg) bgPollCounter++;

            // Minimal diagnostic logging - only every 30 seconds to reduce CPU
            // If these logs stop appearing, the app was suspended/killed
            if (isBg && bgPollCounter % 15 === 0) {
                console.log(`🔄 POLL bg counter=${bgPollCounter}`);
            }

            try {
                // ===== AUDIO LEVEL: Skip entirely in background =====
                // Audio metering is CPU-intensive and not needed in background
                // Only read in foreground for waveform display
                if (!isBg) {
                    const audioLevel = await BackgroundAudioRecorder.getAudioLevel();
                    if (audioLevel > peakAudioLevel) {
                        peakAudioLevel = audioLevel;
                    }
                    await SharedDefaults.setValue('aivoAudioLevel', audioLevel);
                }

                // ===== HEARTBEAT: Every poll in background =====
                // Keyboard has 10-second staleness check (CPU optimized)
                // At 5000ms polling, we update 2x before staleness - safe margin
                await SharedDefaults.setValue('aivoHeartbeat', Date.now());

                // ===== THROTTLED OPERATIONS =====
                // Update Live Activity - in background, only every ~8.4 seconds and only if changed
                liveActivityUpdateCounter++;
                if (!isBg || liveActivityUpdateCounter % 7 === 0) {
                    const totalWords = (await SharedDefaults.getValue('aivoTotalWords')) || 0;
                    if (totalWords !== lastLiveActivityWordCount || !isBg) {
                        lastLiveActivityWordCount = totalWords;
                        LiveActivity.update(totalWords, isSessionActive);
                    }
                }

                // Check auto-disable timer (low overhead read)
                const autoDisableMinutes = await SharedDefaults.getValue('aivoAutoDisableMinutes');
                if (autoDisableMinutes && autoDisableMinutes > 0 && lastActivityTime && isSessionActive) {
                    const inactiveMs = Date.now() - lastActivityTime;
                    const inactiveMinutes = inactiveMs / 60000;
                    if (inactiveMinutes >= autoDisableMinutes) {
                        console.log(`⏱️ Auto-disable triggered after ${autoDisableMinutes} minutes of inactivity`);
                        await cancelRecording();
                        return;
                    }
                }

                // ===== ESSENTIAL BACKGROUND OPERATIONS =====
                // CRITICAL: Check if recording stopped unexpectedly and restart it
                // This is the MOST IMPORTANT thing we do in background - keep the mic alive
                if (isSessionActive) {
                    const stillRecording = await BackgroundAudioRecorder.isRecording();
                    if (!stillRecording) {
                        console.log('🔄 Recording not active but session is - restarting...');
                        try {
                            const restartResult = await BackgroundAudioRecorder.startRecording();
                            if (restartResult.success && restartResult.path) {
                                globalRecordingPath = restartResult.path;
                                recordingStartTime = Date.now();
                                peakAudioLevel = 0;
                                console.log('🔄 Recording restarted successfully at:', restartResult.path);
                                // Only write these if we actually restarted
                                await SharedDefaults.setValue('aivoIsRecording', true);
                                await SharedDefaults.setValue('aivoMicEnabled', true);
                            } else {
                                console.error('🔄 Failed to restart recording');
                            }
                        } catch (restartErr) {
                            console.error('🔄 Error restarting recording:', restartErr);
                        }
                    }
                }

                // NOTE: Transcription requests now come via native event (onTranscribeRequested)
                // No polling needed - native emits event directly to JS

                // Check for actions from keyboard (legacy - still needed for some actions)
                const action = await SharedDefaults.getValue('aivoAction');

                if (action === 'stop') {
                    console.log('⏹️ Stop action received from keyboard');
                    await SharedDefaults.removeValue('aivoAction');
                    lastActivityTime = Date.now();
                    await stopAndTranscribe();
                } else if (action === 'transcribe') {
                    console.log('✅ Transcribe action received from keyboard (legacy)');
                    await SharedDefaults.removeValue('aivoAction');
                    lastActivityTime = Date.now();
                    await stopAndTranscribe();
                } else if (action === 'cancel') {
                    console.log('❌ Cancel action received from keyboard');
                    await SharedDefaults.removeValue('aivoAction');
                    await cancelRecording();
                } else if (action === 'newSegment' && isSessionActive) {
                    console.log('🎤 New segment action received - starting fresh recording');
                    await SharedDefaults.removeValue('aivoAction');
                    lastActivityTime = Date.now();
                    await startNewBackgroundRecording();
                } else if (action === 'start' && isSessionActive) {
                    console.log('🎤 Start action received - starting new recording in background');
                    await SharedDefaults.removeValue('aivoAction');
                    lastActivityTime = Date.now();
                    await startNewBackgroundRecording();
                } else if (action === 'toggleFromLiveActivity') {
                    console.log('🎬 Toggle action received from Live Activity');
                    await SharedDefaults.removeValue('aivoAction');
                    if (isSessionActive) {
                        await cancelRecording();
                    }
                }

                // Schedule next poll
                scheduleNext(pollInterval);
            } catch (err) {
                console.error('Action polling error:', err);
                // Backoff on error to avoid spamming
                scheduleNext(isBg ? BACKGROUND_ERROR_INTERVAL : FOREGROUND_ERROR_INTERVAL);
            }
        };

        // Start the polling loop
        doPoll();
    };

    const startNewBackgroundRecording = async () => {
        try {
            console.log('🎤 User tapped mic - discarding garbage recording and starting fresh...');

            // Cancel/discard the current "garbage" recording (if any)
            // This won't deactivate the session, just stops the current recorder
            if (globalRecordingPath) {
                console.log('🎤 Discarding garbage recording:', globalRecordingPath);
                await BackgroundAudioRecorder.cancelRecording();
            }

            // Start a fresh recording that WILL be transcribed when user taps ✓
            const result = await BackgroundAudioRecorder.startRecording();

            if (!result.success || !result.path) {
                console.error('🎤 Failed to start background recording');
                // Notify keyboard of failure
                await SharedDefaults.setValue('aivoRecordingError', 'Failed to start recording');
                return;
            }

            globalRecordingPath = result.path;
            recordingStartTime = Date.now();
            peakAudioLevel = 0; // Reset peak for new recording segment
            console.log('🎤 Fresh recording started at:', result.path);

            // Update the recording flag so keyboard shows recording UI
            // This indicates we're actively collecting audio for transcription
            await SharedDefaults.setValue('aivoIsRecording', true);

            // Ensure mic toggle shows ON since recording is now active
            await SharedDefaults.setValue('aivoMicEnabled', true);

            // Refresh the session timestamp to keep it "fresh"
            await SharedDefaults.setValue('aivoSessionTimestamp', Date.now());

        } catch (err) {
            console.error('🎤 Background recording error:', err);
        }
    };

    const stopActionPolling = () => {
        isPollingActive = false; // Signal polling loop to stop
        if (actionPollInterval) {
            clearTimeout(actionPollInterval);
            actionPollInterval = null;
        }
        liveActivityUpdateCounter = 0; // Reset counter
        lastLiveActivityWordCount = -1; // Reset to force update on next start
        console.log('🔄 Stopped action polling');
    };

    if (isLoading) {
        return (
            <View style={splashStyles.container}>
                <View style={splashStyles.centerContent}>
                    <View style={splashStyles.logoRow}>
                        <Text style={splashStyles.logoText}>AIV</Text>
                        <View style={splashStyles.oContainer}>
                            <View style={splashStyles.oCircle} />
                            <Text style={splashStyles.logoText}>O</Text>
                        </View>
                    </View>
                    <Text style={splashStyles.subtitle}>NORDIC  VOICE  KEYBOARD</Text>
                </View>
                <View style={splashStyles.bottomContent}>
                    <View style={splashStyles.blueDot} />
                    <Text style={splashStyles.version}>VERSION 1.0</Text>
                </View>
            </View>
        );
    }

    if (showActivationScreen) {
        return <ActivationScreen />;
    }

    if (showRecordScreen) {
        return (
            <RecordScreen
                mode={recordMode}
                onRecordingStarted={handleRecordingStarted}
                onComplete={() => setShowRecordScreen(false)}
            />
        );
    }

    if (!settings.hasCompletedOnboarding) {
        return <OnboardingScreen onComplete={() => { }} />;
    }

    // Show trial offer after onboarding (only once, and only if not already Pro)
    if (hasSeenTrialOffer === false && !subscription.isPro) {
        return <TrialOfferScreen onContinue={handleTrialOfferDismiss} />;
    }

    // Still loading trial offer state
    if (hasSeenTrialOffer === null) {
        return (
            <View style={splashStyles.container}>
                <ActivityIndicator size="large" color="#9966FF" />
            </View>
        );
    }

    return (
        <>
            <NavigationContainer ref={navigationRef}>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="MainTabs" component={MainTabs} />
                    <Stack.Screen name="Account" component={AccountScreen} />
                    <Stack.Screen name="Referral" component={ReferralScreen} />
                    <Stack.Screen name="Plans" component={PlansScreen} />
                </Stack.Navigator>
            </NavigationContainer>

            {/* Upgrade Modal - shows periodically for free users */}
            <UpgradeModal
                visible={showUpgradeModal}
                variant={upgradeModalVariant}
                onClose={() => setShowUpgradeModal(false)}
                onUpgrade={handleUpgradePress}
                wordCount={lastTranscriptionWordCount}
            />
        </>
    );
}

const splashStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
        alignItems: 'center',
        justifyContent: 'center',
    },
    centerContent: {
        alignItems: 'center',
    },
    logoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logoText: {
        fontSize: 56,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: 8,
    },
    oContainer: {
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    oCircle: {
        position: 'absolute',
        width: 68,
        height: 68,
        borderRadius: 34,
        borderWidth: 1,
        borderColor: 'rgba(25, 161, 230, 0.4)',
    },
    subtitle: {
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.4)',
        letterSpacing: 4,
        marginTop: 16,
        fontWeight: '300',
        textTransform: 'uppercase',
    },
    bottomContent: {
        position: 'absolute',
        bottom: 48,
        alignItems: 'center',
        gap: 16,
    },
    blueDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(25, 161, 230, 0.4)',
    },
    version: {
        fontSize: 10,
        color: 'rgba(255, 255, 255, 0.2)',
        letterSpacing: 4,
        fontWeight: '500',
    },
});

export default function App() {
    return (
        <SafeAreaProvider>
            <AppProvider>
                <StatusBar style="light" />
                <AppContent />
            </AppProvider>
        </SafeAreaProvider>
    );
}
