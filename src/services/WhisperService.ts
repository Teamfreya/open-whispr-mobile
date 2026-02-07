import * as FileSystem from 'expo-file-system';

export class WhisperService {
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async transcribe(audioUri: string): Promise<string> {
        try {
            // Read the audio file
            const audioInfo = await FileSystem.getInfoAsync(audioUri);
            if (!audioInfo.exists) {
                throw new Error('Audio file does not exist');
            }

            // Create form data
            const formData = new FormData();
            formData.append('file', {
                uri: audioUri,
                type: 'audio/m4a',
                name: 'recording.m4a',
            } as any);
            formData.append('model', 'whisper-1');
            formData.append('language', 'en');

            // Make API request
            const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                },
                body: formData,
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'Transcription failed');
            }

            const result = await response.json();
            return result.text;
        } catch (error) {
            console.error('Transcription error:', error);
            throw error;
        }
    }
}
