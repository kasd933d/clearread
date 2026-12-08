import { useCallback, useEffect, useRef, useState } from "react";
import { api, OFFLINE_MESSAGE } from "./api/client";
import FocusRuler from "./components/FocusRuler";
import GlossaryPopover from "./components/GlossaryPopover";
import Header from "./components/Header";
import HistoryDrawer from "./components/HistoryDrawer";
import InputPanel from "./components/InputPanel";
import LiveRegion from "./components/LiveRegion";
import ReaderPanel from "./components/ReaderPanel";
import SkipLink from "./components/SkipLink";
import Toolbar from "./components/Toolbar";
import { SettingsProvider, useSettings } from "./context/SettingsContext";
import { samples } from "./data/samples";
import useDictation from "./hooks/useDictation";
import useSpeech from "./hooks/useSpeech";

function isDesktop() {
  return window.matchMedia("(min-width: 1024px)").matches;
}

function ClearRead() {
  const { settings } = useSettings();
  const [toolbarOpen, setToolbarOpen] = useState(isDesktop);
  const [text, setText] = useState("");
  const [level, setLevel] = useState("simple");
  const [sampleIndex, setSampleIndex] = useState(-1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("simplified");
  const [glossaryTarget, setGlossaryTarget] = useState(null);
  const [liveMessage, setLiveMessage] = useState("");

  const headingRef = useRef(null);
  const historyButtonRef = useRef(null);
  const simplifiedTextRef = useRef(null);
  const glossaryTargetRef = useRef(null);
  glossaryTargetRef.current = glossaryTarget;
  const dictationBaseRef = useRef("");

  const announce = useCallback((message) => setLiveMessage(message), []);
  const speech = useSpeech(result ? result.simplified_text : "");

  const checkServer = useCallback(async () => {
    try {
      await api.health();
      setBanner("");
      return true;
    } catch {
      setBanner(OFFLINE_MESSAGE);
      return false;
    }
  }, []);

  useEffect(() => {
    checkServer();
  }, [checkServer]);

  // Scroll reveal observer
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -10% 0px" }
    );

    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [result]);

  function resetResult() {
    setResult(null);
    setError("");
    setGlossaryTarget(null);
  }

  async function handleSimplify(event) {
    event.preventDefault();
    speech.stop();
    setLoading(true);
    setError("");
    setBanner("");
    announce("Simplifying your text.");
    try {
      const next = await api.simplify(text, level);
      setResult(next);
      setActiveTab("simplified");
      setGlossaryTarget(null);
      announce(
        next.demo_mode ? "Simplified. Demo mode: this is a sample result, not from AI." : "Simplified.",
      );
      setTimeout(() => headingRef.current?.focus(), 0);
    } catch (err) {
      setError(err.message);
      setLiveMessage("");
    } finally {
      setLoading(false);
    }
  }

  function handleTrySample() {
    const nextIndex = (sampleIndex + 1) % samples.length;
    const sample = samples[nextIndex];
    setSampleIndex(nextIndex);
    setText(sample.text);
    resetResult();
    announce(`Added sample ${nextIndex + 1} of ${samples.length}: ${sample.label}. ${sample.description}.`);
  }

  function handleClear() {
    setText("");
    resetResult();
    announce("Text cleared.");
    document.getElementById("text-input")?.focus();
  }

  const openDocument = useCallback(
    async (id) => {
      try {
        const next = await api.getDocument(id);
        setResult(next);
        setError("");
        setBanner("");
        setActiveTab("simplified");
        setGlossaryTarget(null);
        setHistoryOpen(false);
        announce(next.demo_mode ? "Opened from history. Demo mode." : "Opened from history.");
        setTimeout(() => headingRef.current?.focus(), 0);
        return "";
      } catch (err) {
        return err.message;
      }
    },
    [announce],
  );

  function closeHistory() {
    setHistoryOpen(false);
    historyButtonRef.current?.focus();
  }

  const selectGlossary = useCallback((item, anchor) => setGlossaryTarget({ item, anchor }), []);

  const closeGlossary = useCallback((returnFocus) => {
    const target = glossaryTargetRef.current;
    setGlossaryTarget(null);
    if (returnFocus && target?.anchor?.isConnected) target.anchor.focus();
  }, []);

  const dictation = useDictation({
    onStart: () => {
      dictationBaseRef.current = text;
      announce("Listening. Speak now.");
    },
    onResult: (transcript) => {
      const base = dictationBaseRef.current.replace(/\s+$/, "");
      setText(base ? `${base} ${transcript}` : transcript);
    },
    onStop: () => announce("Dictation stopped."),
    onError: (message) => {
      setError(message);
      announce(message);
    },
  });

  return (
    <>
      <SkipLink />
      <Header
        historyRef={historyButtonRef}
        historyOpen={historyOpen}
        onHistoryClick={() => setHistoryOpen(true)}
        toolbarOpen={toolbarOpen}
        onToolbarToggle={() => setToolbarOpen((open) => !open)}
      />
      <LiveRegion message={liveMessage} />

      {banner && (
        <div role="status" className="px-4">
          <div className="mx-auto mt-4 flex max-w-screen-2xl flex-wrap items-center gap-3 rounded-xl border-2 border-danger bg-danger-bg px-4 py-3">
            <p className="min-w-[240px] flex-1 text-danger">
              <strong>Server not connected.</strong> {banner}
            </p>
            <button type="button" className="btn btn-secondary" onClick={checkServer}>
              Try again
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-screen-2xl px-4 py-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
        <main
          id="main"
          tabIndex={-1}
          className="space-y-6 pb-[var(--toolbar-space,0px)] outline-none focus:shadow-none lg:pb-0"
        >
          <InputPanel
            text={text}
            onTextChange={setText}
            level={level}
            onLevelChange={setLevel}
            onSubmit={handleSimplify}
            onTrySample={handleTrySample}
            onClear={handleClear}
            onDictate={dictation.toggle}
            dictationSupported={dictation.supported}
            dictating={dictation.listening}
            loading={loading}
            error={error}
            announce={announce}
          />
          <ReaderPanel
            result={result}
            loading={loading}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            speech={speech}
            headingRef={headingRef}
            simplifiedTextRef={simplifiedTextRef}
            glossaryTarget={glossaryTarget}
            onGlossarySelect={selectGlossary}
          />
        </main>
        <Toolbar open={toolbarOpen} onClose={() => setToolbarOpen(false)} />
      </div>

      <FocusRuler
        enabled={settings.focusRuler && Boolean(result)}
        lineHeight={settings.fontSize * settings.lineSpacing}
        anchorRef={simplifiedTextRef}
      />

      {historyOpen && (
        <HistoryDrawer onClose={closeHistory} onOpenDocument={openDocument} announce={announce} />
      )}
      {glossaryTarget && (
        <GlossaryPopover item={glossaryTarget.item} anchor={glossaryTarget.anchor} onClose={closeGlossary} />
      )}
    </>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <ClearRead />
    </SettingsProvider>
  );
}
