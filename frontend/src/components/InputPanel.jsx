import { useEffect, useRef } from "react";
import LevelPicker from "./LevelPicker";

export const MAX_TEXT_LENGTH = 6000;

function MicrophoneIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

export default function InputPanel({
  text,
  onTextChange,
  level,
  onLevelChange,
  onSubmit,
  onTrySample,
  onClear,
  onDictate,
  dictationSupported,
  dictating,
  loading,
  error,
  announce,
}) {
  const announcedLimit = useRef(false);
  const length = text.length;
  const overLimit = length > MAX_TEXT_LENGTH;

  useEffect(() => {
    if (length >= MAX_TEXT_LENGTH * 0.9 && !announcedLimit.current) {
      announcedLimit.current = true;
      announce(
        `${length} of ${MAX_TEXT_LENGTH} characters.${overLimit ? " This is over the limit." : " You are close to the limit."}`,
      );
    } else if (length < MAX_TEXT_LENGTH * 0.9) {
      announcedLimit.current = false;
    }
  }, [length, overLimit, announce]);

  return (
    <form onSubmit={onSubmit} className="panel space-y-6 reveal" noValidate>
      <div className="section-label">
        <span className="counter">01</span> / Input
      </div>
      <h2 className="display text-4xl md:text-5xl">Your text</h2>

      <div>
        <label htmlFor="text-input" className="mb-2 block font-bold">
          Paste the text you want to understand
        </label>
        <textarea
          id="text-input"
          className="field resize-y"
          rows={8}
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          aria-describedby="char-count"
        />
        <p id="char-count" className={`mt-1 text-base ${overLimit ? "font-bold text-danger" : "text-ink-muted"}`}>
          {length.toLocaleString()} of {MAX_TEXT_LENGTH.toLocaleString()} characters
          {overLimit && ". This is over the limit."}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-secondary" onClick={onTrySample}>
          Try a sample
        </button>
        <button type="button" className="btn btn-secondary" onClick={onClear} disabled={length === 0}>
          Clear
        </button>
        {dictationSupported && (
          <button type="button" className="btn btn-secondary" aria-pressed={dictating} onClick={onDictate}>
            <MicrophoneIcon />
            {dictating ? "Stop dictating" : "Dictate"}
          </button>
        )}
      </div>

      <LevelPicker value={level} onChange={onLevelChange} />

      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? "Simplifying..." : "Simplify"}
      </button>

      {error && (
        <p role="alert" className="rounded-xl border-2 border-danger bg-danger-bg px-4 py-3 font-bold text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
