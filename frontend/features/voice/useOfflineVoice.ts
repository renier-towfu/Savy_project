import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error?: string; message?: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechGlobal = typeof globalThis & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

export function useOfflineVoice() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');

  const Recognition = useMemo(() => {
    if (Platform.OS !== 'web') return undefined;
    const speechGlobal = globalThis as SpeechGlobal;
    return speechGlobal.SpeechRecognition ?? speechGlobal.webkitSpeechRecognition;
  }, []);

  const supported = Boolean(Recognition);

  const start = useCallback(() => {
    if (!Recognition) {
      setError('Use your keyboard microphone, then parse the transcript offline.');
      return;
    }

    setError('');
    setTranscript('');
    const recognizer = new Recognition();
    recognizer.lang = 'en-PH';
    recognizer.continuous = false;
    recognizer.interimResults = false;
    recognizer.onresult = (event) => {
      const result = event.results[0]?.[0]?.transcript ?? '';
      setTranscript(result);
    };
    recognizer.onerror = (event) => {
      setError(event.message ?? event.error ?? 'Speech recognition error.');
    };
    recognizer.onend = () => setListening(false);
    recognizer.start();
    setListening(true);

    return () => {
      recognizer.abort?.();
      setListening(false);
    };
  }, [Recognition]);

  const stop = useCallback(() => {
    setListening(false);
  }, []);

  useEffect(() => () => setListening(false), []);

  return {
    supported,
    listening,
    transcript,
    error,
    start,
    stop,
    setTranscript,
    setError,
  };
}
