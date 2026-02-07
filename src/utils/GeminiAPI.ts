// Mode processing utility
// AIVO - Nordic-first AI voice keyboard

import { processText } from './api';

// ============================================================================
// NORDIC SPEECH CLEANUP - Phase 2 (Language-aware)
// Only applies rules for the user's selected languages
// ============================================================================

type LangCode = 'en' | 'sv' | 'no' | 'da' | 'fi' | 'is';

// Filler words organized by language — only true fillers, not meaningful words
const FILLERS_BY_LANG: Record<LangCode, string[]> = {
    en: [
        // Hesitation sounds
        'um', 'uh', 'umm', 'uhh', 'er', 'err', 'ah', 'ahh', 'hmm', 'hm',
        // Hedge words (note: 'like' removed - too often used as a meaningful verb)
        'basically', 'actually', 'literally', 'honestly',
        'obviously', 'clearly', 'essentially', 'technically',
        // Verbal tics (note: removed 'you know' - often part of real questions like "do you know")
        'i mean', 'kind of', 'sort of', 'kinda', 'sorta',
    ],
    sv: [
        // Hesitation sounds
        'öh', 'öhm', 'äh', 'ähm', 'eh', 'ehm',
        // True fillers only (removed: bara=just, ju=emphasis, väl=well)
        'liksom', 'typ', 'asså', 'alltså', 'ba',
        'liksom ba', 'typ som', 'asså typ',
        // Verbal tics
        'du vet', 'vet du', 'eller hur', 'förstår du', 'fattar du',
        'jag menar', 'menar jag', 'så att säga', 'på något sätt',
        'på nåt sätt',
    ],
    no: [
        // Hesitation sounds
        'øh', 'øhm', 'eh', 'ehm',
        // True fillers only (removed: bare=just, jo=yes, vel=well)
        'liksom', 'altså', 'ass', 'ba', 'lissom', 'på en måte',
        // Verbal tics
        'ikke sant', 'skjønner du', 'vet du', 'forstår du',
        'jeg mener', 'mener jeg', 'holdt jeg på å si',
    ],
    da: [
        // Hesitation sounds
        'øh', 'øhm', 'eh', 'ehm',
        // True fillers only (removed: ikke=not, jo=yes, vel=well, bare=just)
        'ligesom', 'altså', 'sådan',
        'hvad hedder det', 'hvad er det nu',
        // Verbal tics
        'ved du', 'ved du hvad', 'forstår du',
        'jeg mener', 'mener jeg', 'på en måde',
    ],
    fi: [
        // Hesitation sounds
        'öö', 'ää', 'mm', 'tota', 'totanoin', 'tuota',
        // Common fillers
        'niinku', 'silleen', 'jotenkin', 'tavallaan', 'siis',
        'niinku silleen', 'tota noin',
        // Verbal tics
        'tiedätkö', 'tieksä', 'ymmärrätkö', 'tarkoitan', 'siis niinku',
        'tai siis', 'no siis', 'joo siis',
    ],
    is: [
        // Hesitation sounds
        'öö', 'ææ', 'eh', 'ehm', 'úff',
        // Common fillers
        'eins og', 'alveg eins og', 'svona', 'nákvæmlega', 'bara svona',
        'þú veist', 'veistu', 'sko', 'jæja',
        // Verbal tics
        'skilurðu', 'ég meina', 'meina ég', 'á vissan hátt',
        'eða hvað', 'er það ekki',
    ],
};

// Universal hesitation sounds (safe to remove regardless of language)
const UNIVERSAL_HESITATIONS = ['hm', 'hmm', 'mm'];

// False start patterns by language
const FALSE_STARTS_BY_LANG: Record<LangCode, RegExp[]> = {
    en: [
        /\b(\w+)\s+\1\b/gi,
        /\b(i|we|they|he|she|it)\s+(i|we|they|he|she|it)\b/gi,
        /\b(was|were|is|are|have|had|will|would|can|could)\s+\1\b/gi,
    ],
    sv: [
        /\b(\w+)\s+\1\b/gi,
        /\b(jag|vi|de|han|hon|det|den)\s+\1\b/gi,
        /\b(var|är|har|hade|ska|skulle|kan|kunde)\s+\1\b/gi,
    ],
    no: [
        /\b(\w+)\s+\1\b/gi,
        /\b(jeg|vi|de|han|hun|det|den)\s+\1\b/gi,
    ],
    da: [
        /\b(\w+)\s+\1\b/gi,
        /\b(jeg|vi|de|han|hun|det|den)\s+\1\b/gi,
    ],
    fi: [
        /\b(\w+)\s+\1\b/gi,
        /\b(minä|mä|sinä|sä|hän|me|te|he)\s+\1\b/gi,
    ],
    is: [
        /\b(\w+)\s+\1\b/gi,
        /\b(ég|þú|hann|hún|það|við|þið|þeir|þær)\s+\1\b/gi,
    ],
};

// Spoken-to-written rules by language
// NOTE: Removed Swedish number words (ett, tre, fem, sex, etc.) because they
// are extremely common everyday words that get incorrectly converted to digits
type SpokenRule = { pattern: RegExp; replacement: string };

const SPOKEN_TO_WRITTEN_BY_LANG: Record<LangCode, SpokenRule[]> = {
    en: [
        // Punctuation commands
        { pattern: /\bcomma\b/gi, replacement: ',' },
        { pattern: /\bperiod\b/gi, replacement: '.' },
        { pattern: /\bfull stop\b/gi, replacement: '.' },
        { pattern: /\bquestion mark\b/gi, replacement: '?' },
        { pattern: /\bexclamation mark\b/gi, replacement: '!' },
        { pattern: /\bexclamation point\b/gi, replacement: '!' },
        { pattern: /\bcolon\b/gi, replacement: ':' },
        { pattern: /\bsemicolon\b/gi, replacement: ';' },
        { pattern: /\bnew line\b/gi, replacement: '\n' },
        { pattern: /\bnew paragraph\b/gi, replacement: '\n\n' },
        // Abbreviations
        { pattern: /\betc\b/gi, replacement: 'etc.' },
        { pattern: /\betcetera\b/gi, replacement: 'etc.' },
    ],
    sv: [
        // Punctuation commands
        { pattern: /\bkomma\b/gi, replacement: ',' },
        { pattern: /\bpunkt\b/gi, replacement: '.' },
        { pattern: /\bfrågetecken\b/gi, replacement: '?' },
        { pattern: /\butropstecken\b/gi, replacement: '!' },
        { pattern: /\bkolon\b/gi, replacement: ':' },
        { pattern: /\bsemikolon\b/gi, replacement: ';' },
        { pattern: /\bny rad\b/gi, replacement: '\n' },
        { pattern: /\bnytt stycke\b/gi, replacement: '\n\n' },
        // Abbreviations
        { pattern: /\bosv\b/gi, replacement: 'osv.' },
        { pattern: /\boch så vidare\b/gi, replacement: 'osv.' },
    ],
    no: [
        // Punctuation commands
        { pattern: /\bkomma\b/gi, replacement: ',' },
        { pattern: /\bpunktum\b/gi, replacement: '.' },
        { pattern: /\bspørsmålstegn\b/gi, replacement: '?' },
        { pattern: /\butropstegn\b/gi, replacement: '!' },
        { pattern: /\bny linje\b/gi, replacement: '\n' },
        { pattern: /\bnytt avsnitt\b/gi, replacement: '\n\n' },
    ],
    da: [
        // Punctuation commands (shares komma/kolon with Swedish/Norwegian)
        { pattern: /\bkomma\b/gi, replacement: ',' },
        { pattern: /\bpunktum\b/gi, replacement: '.' },
        { pattern: /\bspørgsmålstegn\b/gi, replacement: '?' },
        { pattern: /\budråbstegn\b/gi, replacement: '!' },
        { pattern: /\bny linje\b/gi, replacement: '\n' },
        { pattern: /\bnyt afsnit\b/gi, replacement: '\n\n' },
    ],
    fi: [
        // Punctuation commands
        { pattern: /\bpilkku\b/gi, replacement: ',' },
        { pattern: /\bpiste\b/gi, replacement: '.' },
        { pattern: /\bkysymysmerkki\b/gi, replacement: '?' },
        { pattern: /\bhuutomerkki\b/gi, replacement: '!' },
        { pattern: /\buusi rivi\b/gi, replacement: '\n' },
        { pattern: /\buusi kappale\b/gi, replacement: '\n\n' },
    ],
    is: [
        // Punctuation commands
        { pattern: /\bkomma\b/gi, replacement: ',' },
        { pattern: /\bpunktur\b/gi, replacement: '.' },
        { pattern: /\bspurningarmerki\b/gi, replacement: '?' },
        { pattern: /\bupphrópunarmerki\b/gi, replacement: '!' },
        { pattern: /\bný lína\b/gi, replacement: '\n' },
        { pattern: /\bný málsgrein\b/gi, replacement: '\n\n' },
    ],
};

// ============================================================================
// MAIN CLEANUP FUNCTION
// ============================================================================

/**
 * Language-aware transcription cleanup
 * Only applies filler removal and normalization for the specified languages
 * @param text - raw transcription text
 * @param languages - array of language codes to apply rules for (e.g. ['sv', 'en'])
 */
export function cleanupTranscription(text: string, languages: LangCode[] = ['no', 'en']): string {
    if (!text || text.trim() === '') {
        return text;
    }

    let cleaned = text;

    // Step 1: Apply spoken-to-written conversions for selected languages only
    for (const lang of languages) {
        const rules = SPOKEN_TO_WRITTEN_BY_LANG[lang];
        if (rules) {
            for (const { pattern, replacement } of rules) {
                cleaned = cleaned.replace(pattern, replacement);
            }
        }
    }

    // Step 2: Build filler list from selected languages only
    const fillers: string[] = [...UNIVERSAL_HESITATIONS];
    for (const lang of languages) {
        const langFillers = FILLERS_BY_LANG[lang];
        if (langFillers) {
            fillers.push(...langFillers);
        }
    }
    // Sort by length (longest first) to match multi-word phrases before single words
    const sortedFillers = fillers.sort((a, b) => b.length - a.length);

    // Remove filler words/phrases (case-insensitive)
    for (const filler of sortedFillers) {
        const escapedFiller = filler.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(?<=^|\\s)${escapedFiller}[,.]?(?=\\s|$)`, 'gi');
        cleaned = cleaned.replace(regex, ' ');
    }

    // Step 3: Remove false starts for selected languages only
    for (const lang of languages) {
        const patterns = FALSE_STARTS_BY_LANG[lang];
        if (patterns) {
            for (const pattern of patterns) {
                cleaned = cleaned.replace(pattern, '$1');
            }
        }
    }

    // Step 4: Clean up multiple spaces
    cleaned = cleaned.replace(/\s+/g, ' ');

    // Step 5: Clean up spacing around punctuation
    cleaned = cleaned.replace(/\s+([.,!?;:])/g, '$1');
    cleaned = cleaned.replace(/([.,!?;:])(?!\s|$)/g, '$1 ');

    // Step 6: Capitalize first letter of sentences
    cleaned = cleaned.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (match, p1, p2) => {
        return p1 + p2.toUpperCase();
    });

    // Step 7: Capitalize standalone "I" only if English is selected
    if (languages.includes('en')) {
        cleaned = cleaned.replace(/\bi\b/g, 'I');
    }

    // Step 8: Trim and ensure first character is capitalized
    cleaned = cleaned.trim();
    if (cleaned.length > 0) {
        cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }

    // Step 9: Ensure proper ending punctuation
    if (cleaned.length > 0 && !/[.!?]$/.test(cleaned)) {
        cleaned += '.';
    }

    // Step 10: Final cleanup - remove any double spaces or orphaned punctuation
    cleaned = cleaned.replace(/\s+/g, ' ');
    cleaned = cleaned.replace(/^\s*[.,!?;:]\s*/g, '');
    cleaned = cleaned.replace(/\s*[.,!?;:]\s*[.,!?;:]/g, '.');

    return cleaned.trim();
}

export interface Mode {
    id: string;
    name: string;
    icon: string;
    description: string;
    systemPrompt: string;
    isBuiltIn: boolean;
}

export const DEFAULT_MODES: Mode[] = [
    {
        id: 'accurate',
        name: 'Accurate',
        icon: 'crosshair',
        description: 'Clean transcription with Nordic filler words removed',
        systemPrompt: '', // Empty = no mode-specific processing (base cleanup still applies)
        isBuiltIn: true,
    },
    {
        id: 'fix-grammar',
        name: 'Fix Grammar',
        icon: 'edit-3',
        description: 'Corrects grammar and punctuation',
        systemPrompt: 'You are a multilingual grammar assistant specializing in Nordic languages (Swedish, Norwegian, Danish, Finnish) and English. Fix any grammar, spelling, and punctuation errors in the following text. The text may be in any of these languages or contain code-switching between them. Keep the original language, meaning and style. Preserve Nordic characters (å, ä, ö, ø, æ) correctly. Only output the corrected text, nothing else.',
        isBuiltIn: true,
    },
    {
        id: 'professional',
        name: 'Professional',
        icon: 'briefcase',
        description: 'Direct Nordic professional tone',
        systemPrompt: 'Rewrite the following text in a professional tone. Use a direct, clear Nordic communication style — avoid overly formal or flowery American business language. Be concise and straightforward. The text may be in Swedish, Norwegian, Danish, Finnish, or English. Keep the original language. Preserve Nordic characters (å, ä, ö, ø, æ). Only output the rewritten text, nothing else.',
        isBuiltIn: true,
    },
    {
        id: 'casual',
        name: 'Casual',
        icon: 'smile',
        description: 'Natural and friendly Nordic tone',
        systemPrompt: 'Rewrite the following text in a casual, friendly, conversational tone. Make it sound natural and relaxed, like a Nordic person texting a friend. The text may be in Swedish, Norwegian, Danish, Finnish, or English. Keep the original language. Code-switching between English and Nordic is fine if it feels natural. Preserve Nordic characters (å, ä, ö, ø, æ). Only output the rewritten text, nothing else.',
        isBuiltIn: true,
    },
    {
        id: 'summarize',
        name: 'Summarize',
        icon: 'file-text',
        description: 'Creates a concise summary',
        systemPrompt: 'Summarize the following text concisely while keeping the key points. The text may be in Swedish, Norwegian, Danish, Finnish, or English. Keep the original language. Preserve Nordic characters (å, ä, ö, ø, æ). Only output the summary, nothing else.',
        isBuiltIn: true,
    },
    {
        id: 'bullet-points',
        name: 'Bullet Points',
        icon: 'list',
        description: 'Converts text to bullet points',
        systemPrompt: 'Convert the following text into clear, organized bullet points. The text may be in Swedish, Norwegian, Danish, Finnish, or English. Keep the original language. Preserve Nordic characters (å, ä, ö, ø, æ). Only output the bullet points, nothing else.',
        isBuiltIn: true,
    },
];

export function buildDictionaryContext(dictionaryJson: string | null): string {
    if (!dictionaryJson) return '';
    try {
        const entries: { word: string }[] = JSON.parse(dictionaryJson);
        if (entries.length === 0) return '';
        const words = entries.map(e => e.word).join(', ');
        return `\n\nIMPORTANT: The user's personal vocabulary includes these terms that must be preserved exactly as written (do not correct, rephrase, or alter their spelling): ${words}`;
    } catch {
        return '';
    }
}

export async function processWithGemini(text: string, systemPrompt: string): Promise<string> {
    return processText(text, systemPrompt);
}
