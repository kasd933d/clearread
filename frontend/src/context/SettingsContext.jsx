import { createContext, useContext, useEffect, useMemo, useReducer } from "react";

const STORAGE_KEY = "clearread_settings";

export const FONT_FAMILIES = {
  atkinson: '"Atkinson Hyperlegible", "Lexend", system-ui, sans-serif',
  lexend: '"Lexend", "Atkinson Hyperlegible", system-ui, sans-serif',
  system: 'system-ui, -apple-system, "Segoe UI", sans-serif',
};
const THEMES = ["light", "dark", "high-contrast", "sepia"];
const LINE_SPACINGS = [1.5, 1.8, 2.2];
const LETTER_SPACINGS = ["normal", "wide"];

function systemDefaults() {
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return {
    fontFamily: "atkinson",
    fontSize: 18,
    lineSpacing: 1.5,
    letterSpacing: "normal",
    theme: prefersDark ? "dark" : "light",
    focusRuler: false,
    reduceMotion: Boolean(prefersReducedMotion),
  };
}

function sanitize(saved) {
  const settings = systemDefaults();
  if (!saved || typeof saved !== "object") return settings;
  if (Object.hasOwn(FONT_FAMILIES, saved.fontFamily)) settings.fontFamily = saved.fontFamily;
  if (THEMES.includes(saved.theme)) settings.theme = saved.theme;
  if (Number.isInteger(saved.fontSize) && saved.fontSize >= 16 && saved.fontSize <= 32) {
    settings.fontSize = saved.fontSize;
  }
  if (LINE_SPACINGS.includes(saved.lineSpacing)) settings.lineSpacing = saved.lineSpacing;
  if (LETTER_SPACINGS.includes(saved.letterSpacing)) settings.letterSpacing = saved.letterSpacing;
  if (typeof saved.focusRuler === "boolean") settings.focusRuler = saved.focusRuler;
  if (typeof saved.reduceMotion === "boolean") settings.reduceMotion = saved.reduceMotion;
  return settings;
}

function loadSettings() {
  try {
    return sanitize(JSON.parse(window.localStorage.getItem(STORAGE_KEY)));
  } catch {
    return systemDefaults();
  }
}

function reducer(state, action) {
  switch (action.type) {
    case "set":
      return { ...state, [action.key]: action.value };
    case "reset":
      return systemDefaults();
    default:
      throw new Error(`Unknown settings action: ${action.type}`);
  }
}

function applySettings(settings) {
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.dataset.motion = settings.reduceMotion ? "reduced" : "full";
  root.style.colorScheme = settings.theme === "dark" ? "dark" : "light";
  root.style.setProperty("--font-family", FONT_FAMILIES[settings.fontFamily]);
  root.style.setProperty("--reader-font-size", `${settings.fontSize}px`);
  root.style.setProperty("--line-spacing", settings.lineSpacing);
  root.style.setProperty("--letter-spacing", settings.letterSpacing === "wide" ? "0.08em" : "normal");
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* Storage can be unavailable in private mode; settings still apply for this visit. */
  }
}

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, dispatch] = useReducer(reducer, null, loadSettings);

  useEffect(() => {
    applySettings(settings);
  }, [settings]);

  const value = useMemo(
    () => ({
      settings,
      setSetting: (key, value) => dispatch({ type: "set", key, value }),
      resetSettings: () => dispatch({ type: "reset" }),
    }),
    [settings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used inside SettingsProvider");
  return context;
}
