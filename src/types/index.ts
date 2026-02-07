export type Language = 'da' | 'no' | 'fi' | 'sv' | 'en' | 'is';

export interface LanguageOption {
    code: Language;
    name: string;
    nativeName: string;
    flag: string;
    whisperCode: string;
}

export interface AppSettings {
    openaiApiKey: string;
    selectedLanguages: Language[];
    primaryLanguage: Language;
    autoCopy: boolean;
    hapticFeedback: boolean;
    hasCompletedOnboarding: boolean;
    plan?: 'basic' | 'pro';
}

export interface Transcription {
    id: string;
    text: string;
    timestamp: number;
    duration: number;
    language: Language;
}

export const LANGUAGES: Record<Language, LanguageOption> = {
    da: {
        code: 'da',
        name: 'Danish',
        nativeName: 'Dansk',
        flag: '🇩🇰',
        whisperCode: 'da',
    },
    no: {
        code: 'no',
        name: 'Norwegian',
        nativeName: 'Norsk',
        flag: '🇳🇴',
        whisperCode: 'no',
    },
    fi: {
        code: 'fi',
        name: 'Finnish',
        nativeName: 'Suomi',
        flag: '🇫🇮',
        whisperCode: 'fi',
    },
    is: {
        code: 'is',
        name: 'Icelandic',
        nativeName: 'Íslenska',
        flag: '🇮🇸',
        whisperCode: 'is',
    },
    sv: {
        code: 'sv',
        name: 'Swedish',
        nativeName: 'Svenska',
        flag: '🇸🇪',
        whisperCode: 'sv',
    },
    en: {
        code: 'en',
        name: 'English',
        nativeName: 'English',
        flag: '🇬🇧',
        whisperCode: 'en',
    },
};
