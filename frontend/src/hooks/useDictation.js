import { useCallback, useEffect, useRef, useState } from "react";

const ERROR_MESSAGES = {
  "not-allowed": "Microphone access was blocked. Allow the microphone in your browser and try again.",
  "service-not-allowed": "Dictation is not allowed on this device.",
  "no-speech": "No speech was heard. Try again.",
  network: "Dictation needs an internet connection.",
  "audio-capture": "No microphone was found. Check that a microphone is connected.",
};

export default function useDictation({ onResult, onStart, onStop, onError }) {
  const Recognition =
    typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const supported = Boolean(Recognition);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const callbacksRef = useRef({ onResult, onStart, onStop, onError });
  callbacksRef.current = { onResult, onStart, onStop, onError };

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = document.documentElement.lang || "en-US";

    let finalText = "";
    let failed = false;
    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      callbacksRef.current.onResult(finalText + interim);
    };

    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      failed = true;
      callbacksRef.current.onError(ERROR_MESSAGES[event.error] || "Dictation stopped unexpectedly. Try again.");
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      if (!failed) callbacksRef.current.onStop();
    };

    try {
      recognition.start();
    } catch {
      return; // A recognition request is already running.
    }
    recognitionRef.current = recognition;
    setListening(true);
    callbacksRef.current.onStart();
  }, [Recognition, listening, stop]);

  useEffect(
    () => () => {
      recognitionRef.current?.abort();
    },
    [],
  );

  return { supported, listening, toggle, stop };
}
