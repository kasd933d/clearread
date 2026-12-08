import { useEffect, useRef } from "react";
import { useSettings } from "../context/SettingsContext";
import { RadioGroup } from "./LevelPicker";

const FONT_OPTIONS = [
  { value: "atkinson", label: "Atkinson Hyperlegible" },
  { value: "lexend", label: "Lexend" },
  { value: "system", label: "System" },
];
const SPACING_OPTIONS = [
  { value: 1.5, label: "Normal", hint: "1.5" },
  { value: 1.8, label: "Relaxed", hint: "1.8" },
  { value: 2.2, label: "Wide", hint: "2.2" },
];
const LETTER_OPTIONS = [
  { value: "normal", label: "Normal" },
  { value: "wide", label: "Wide" },
];
const THEME_OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "high-contrast", label: "High Contrast" },
  { value: "sepia", label: "Sepia" },
];

function Toggle({ pressed, onChange, children }) {
  return (
    <button type="button" className="btn btn-secondary" aria-pressed={pressed} onClick={() => onChange(!pressed)}>
      <span
        aria-hidden="true"
        className="inline-block h-5 w-5 shrink-0 rounded border-2 border-current"
        style={{ background: pressed ? "var(--color-primary)" : "transparent" }}
      />
      {children}
    </button>
  );
}

export default function Toolbar({ open, onClose }) {
  const { settings, setSetting, resetSettings } = useSettings();
  const panelRef = useRef(null);

  // Below the desktop breakpoint the toolbar is a bottom sheet, so the page needs
  // matching free space underneath to keep its last content reachable.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const sync = () => {
      document.documentElement.style.setProperty("--toolbar-space", `${panel.getBoundingClientRect().height}px`);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [open]);

  return (
    <aside
      ref={panelRef}
      id="accessibility-toolbar"
      aria-labelledby="toolbar-title"
      hidden={!open}
      className="fixed inset-x-0 bottom-0 z-30 max-h-[75vh] space-y-6 overflow-y-auto rounded-t-2xl border border-border bg-surface p-6 shadow-[0_-8px_32px_rgba(0,0,0,0.4)] lg:static lg:z-auto lg:max-h-none lg:space-y-5 lg:overflow-visible lg:rounded-2xl lg:p-6 lg:shadow-none"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="section-label mb-2">
            <span className="counter">03</span> / Settings
          </div>
          <h2 id="toolbar-title" className="display text-2xl">
            Accessibility
          </h2>
        </div>
        <button type="button" className="btn btn-secondary lg:hidden" onClick={onClose}>
          Hide
        </button>
      </div>

      <RadioGroup
        label="Font"
        options={FONT_OPTIONS}
        value={settings.fontFamily}
        onChange={(value) => setSetting("fontFamily", value)}
      />

      <div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="font-size" className="font-bold">
            Text size
          </label>
          <output htmlFor="font-size" className="tabular-nums">
            {settings.fontSize} px
          </output>
        </div>
        <input
          id="font-size"
          type="range"
          className="range"
          min="16"
          max="32"
          step="2"
          value={settings.fontSize}
          onChange={(event) => setSetting("fontSize", Number(event.target.value))}
        />
      </div>

      <RadioGroup
        label="Line spacing"
        options={SPACING_OPTIONS}
        value={settings.lineSpacing}
        onChange={(value) => setSetting("lineSpacing", value)}
      />

      <RadioGroup
        label="Letter spacing"
        options={LETTER_OPTIONS}
        value={settings.letterSpacing}
        onChange={(value) => setSetting("letterSpacing", value)}
      />

      <RadioGroup
        label="Theme"
        options={THEME_OPTIONS}
        value={settings.theme}
        onChange={(value) => setSetting("theme", value)}
      />

      <div>
        <div className="mb-2 font-bold" id="toggles-label">
          Reading aids
        </div>
        <div role="group" aria-labelledby="toggles-label" className="flex flex-wrap gap-3">
          <Toggle
            pressed={settings.focusRuler}
            onChange={(value) => setSetting("focusRuler", value)}
          >
            Focus Ruler
          </Toggle>
          <Toggle pressed={settings.reduceMotion} onChange={(value) => setSetting("reduceMotion", value)}>
            Reduce Motion
          </Toggle>
        </div>
        {settings.focusRuler && (
          <p id="focus-ruler-hint" className="mt-2 text-base text-ink-muted">
            Move the pointer over the text, or press the up and down arrows outside a control, to place the ruler.
          </p>
        )}
      </div>

      <button type="button" className="btn btn-secondary" onClick={resetSettings}>
        Reset to defaults
      </button>
    </aside>
  );
}
