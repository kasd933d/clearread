import { useCallback, useEffect, useRef, useState } from "react";

const WORDS_PER_MINUTE = 160;
// Browsers without word boundary events get sentence highlights after this wait.
const BOUNDARY_WAIT_MS = 1000;

function findSentences(text) {
  const sentences = [];
  const pattern = /[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g;
  let match;
  while ((match = pattern.exec(text))) {
    sentences.push({ start: match.index, end: match.index + match[0].length });
  }
  return sentences;
}

function wordEnd(text, start) {
  const match = /^\S+/.exec(text.slice(start));
  return start + (match ? match[0].length : 1);
}

function isChromiumDesktop() {
  const agent = navigator.userAgent;
  return /Chrome/.test(agent) && !/Android|iPhone|iPad/.test(agent);
}

const IDLE = { speaking: false, paused: false };

export default function useSpeech(text) {
  const supported =
    typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  const synth = supported ? window.speechSynthesis : null;
  const [status, setStatus] = useState(IDLE);
  const [activeRange, setActiveRange] = useState(null);
  const [rate, setRate] = useState(1);
  const [voices, setVoices] = useState([]);
  const [voiceURI, setVoiceURI] = useState("");

  const utteranceRef = useRef(null);
  const liveRef = useRef({ speaking: false, paused: false, started: false, lastIndex: 0 });
  const timersRef = useRef([]);
  const keepAliveRef = useRef(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const stop = useCallback(() => {
    if (!supported) return;
    synth.cancel();
    clearTimers();
    if (keepAliveRef.current !== null) {
      clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }
    utteranceRef.current = null;
    liveRef.current = { speaking: false, paused: false, started: false, lastIndex: 0 };
    setStatus(IDLE);
    setActiveRange(null);
  }, [supported, synth, clearTimers]);

  const speak = useCallback(
    (fromIndex = 0) => {
      if (!supported || !text) return;
      const chunk = text.slice(fromIndex);
      const utterance = new SpeechSynthesisUtterance(chunk);
      const voice = voices.find((candidate) => candidate.voiceURI === voiceURI);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = document.documentElement.lang || "en-US";
      }
      utterance.rate = rate;

      utteranceRef.current = utterance;
      liveRef.current = { speaking: true, paused: false, started: false, lastIndex: fromIndex };
      setStatus({ speaking: true, paused: false });
      setActiveRange(null);

      let boundarySeen = false;

      const scheduleSentenceFallback = () => {
        let delay = 0;
        findSentences(text)
          .filter((sentence) => sentence.end > fromIndex)
          .forEach((sentence) => {
            const start = Math.max(sentence.start, fromIndex);
            const words = text.slice(start, sentence.end).trim().split(/\s+/).length;
            timersRef.current.push(
              setTimeout(() => {
                if (utteranceRef.current !== utterance) return;
                liveRef.current.lastIndex = start;
                setActiveRange({ start, end: sentence.end });
              }, delay),
            );
            delay += Math.max(600, (words / (WORDS_PER_MINUTE * rate)) * 60000);
          });
      };

      const finish = () => {
        if (utteranceRef.current !== utterance) return;
        clearTimers();
        if (keepAliveRef.current !== null) {
          clearInterval(keepAliveRef.current);
          keepAliveRef.current = null;
        }
        utteranceRef.current = null;
        liveRef.current = { speaking: false, paused: false, started: false, lastIndex: 0 };
        setStatus(IDLE);
        setActiveRange(null);
      };

      utterance.onstart = () => {
        if (utteranceRef.current !== utterance) return;
        liveRef.current.started = true;
        timersRef.current.push(
          setTimeout(() => {
            if (utteranceRef.current === utterance && !boundarySeen) scheduleSentenceFallback();
          }, BOUNDARY_WAIT_MS),
        );
      };

      utterance.onboundary = (event) => {
        if (utteranceRef.current !== utterance) return;
        if (event.name && event.name !== "word") return;
        boundarySeen = true;
        clearTimers();
        const start = fromIndex + event.charIndex;
        const end = event.charLength ? start + event.charLength : wordEnd(text, start);
        liveRef.current.lastIndex = start;
        setActiveRange({ start, end });
      };

      utterance.onend = finish;
      utterance.onerror = finish;

      synth.cancel();
      // Some browsers drop an utterance that is queued in the same tick as cancel().
      timersRef.current.push(
        setTimeout(() => {
          if (utteranceRef.current !== utterance) return;
          synth.speak(utterance);
          // Desktop Chrome and Edge stop long utterances unless playback is nudged.
          if (isChromiumDesktop()) {
            keepAliveRef.current = setInterval(() => {
              if (utteranceRef.current === utterance && !liveRef.current.paused) {
                synth.pause();
                synth.resume();
              }
            }, 10000);
          }
        }, 50),
      );
    },
    [supported, synth, text, voices, voiceURI, rate, clearTimers],
  );

  const pause = useCallback(() => {
    if (!supported || !liveRef.current.speaking) return;
    synth.pause();
    liveRef.current.paused = true;
    setStatus({ speaking: true, paused: true });
  }, [supported, synth]);

  const resume = useCallback(() => {
    if (!supported) return;
    synth.resume();
    liveRef.current.paused = false;
    setStatus({ speaking: true, paused: false });
  }, [supported, synth]);

  const play = useCallback(() => {
    if (liveRef.current.paused) resume();
    else speak(0);
  }, [resume, speak]);

  useEffect(() => {
    if (!supported) return;
    const loadVoices = () => setVoices(synth.getVoices());
    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);
    return () => synth.removeEventListener("voiceschanged", loadVoices);
  }, [supported, synth]);

  // Changing speed or voice while reading restarts from the current word.
  useEffect(() => {
    const live = liveRef.current;
    if (live.speaking && !live.paused && live.started) speak(live.lastIndex);
  }, [rate, voiceURI, speak]);

  useEffect(() => {
    stop();
  }, [text, stop]);

  return {
    supported,
    speaking: status.speaking,
    paused: status.paused,
    activeRange,
    rate,
    setRate,
    voices,
    voiceURI,
    setVoiceURI,
    play,
    pause,
    resume,
    stop,
  };
}
