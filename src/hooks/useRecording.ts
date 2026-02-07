import { useState, useRef } from 'react';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { RecordingState } from '../types';
import { WhisperService } from '../services/WhisperService';
import { useApp } from '../context/AppContext';

export const useRecording = () => {
    const { settings, addTranscription } = useApp();
    const [state, setState] = useState<RecordingState>('idle');
    const [transcribedText, setTranscribedText] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [duration, setDuration] = useState(0);

    const recordingRef = useRef<Audio.Recording | null>(null);
    const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const startRecording = async () => {
        try {
            setError(null);
            setTranscribedText('');
            setDuration(0);

            // Request permissions
            const permission = await Audio.requestPermissionsAsync();
            if (!permission.granted) {
                throw new Error('Microphone permission not granted');
            }

            // Configure audio mode
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            // Start recording
            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );

            recordingRef.current = recording;
            setState('recording');

            if (settings.hapticFeedback) {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }

            // Start duration counter
            durationIntervalRef.current = setInterval(() => {
                setDuration((prev) => prev + 0.1);
            }, 100);
        } catch (err) {
            console.error('Failed to start recording:', err);
            setError(err instanceof Error ? err.message : 'Failed to start recording');
            setState('error');
        }
    };

    const stopRecording = async () => {
        try {
            if (!recordingRef.current) {
                return;
            }

            setState('processing');

            // Clear duration interval
            if (durationIntervalRef.current) {
                clearInterval(durationIntervalRef.current);
                durationIntervalRef.current = null;
            }

            if (settings.hapticFeedback) {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }

            // Stop recording
            await recordingRef.current.stopAndUnloadAsync();
            const uri = recordingRef.current.getURI();
            recordingRef.current = null;

            if (!uri) {
                throw new Error('No recording URI');
            }

            // Check if API key is set
            if (!settings.openaiApiKey) {
                throw new Error('OpenAI API key not set. Please configure it in settings.');
            }

            // Transcribe
            const whisperService = new WhisperService(settings.openaiApiKey);
            const text = await whisperService.transcribe(uri);

            setTranscribedText(text);

            // Save to history
            await addTranscription({
                id: Date.now().toString(),
                text,
                timestamp: Date.now(),
                duration: Math.round(duration * 10) / 10,
                provider: 'openai',
            });

            // Auto-copy to clipboard
            if (settings.autoCopy) {
                await Clipboard.setStringAsync(text);
            }

            if (settings.hapticFeedback) {
                await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }

            setState('idle');
        } catch (err) {
            console.error('Failed to stop recording:', err);
            setError(err instanceof Error ? err.message : 'Failed to process recording');
            setState('error');

            if (settings.hapticFeedback) {
                await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            }
        }
    };

    const cancelRecording = async () => {
        if (recordingRef.current) {
            await recordingRef.current.stopAndUnloadAsync();
            recordingRef.current = null;
        }

        if (durationIntervalRef.current) {
            clearInterval(durationIntervalRef.current);
            durationIntervalRef.current = null;
        }

        setState('idle');
        setDuration(0);
        setTranscribedText('');
        setError(null);
    };

    return {
        state,
        transcribedText,
        error,
        duration,
        startRecording,
        stopRecording,
        cancelRecording,
    };
};
