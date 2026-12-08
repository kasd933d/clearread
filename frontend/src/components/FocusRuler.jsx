import { useEffect, useState } from "react";

export default function FocusRuler({ enabled, lineHeight, anchorRef }) {
  const [center, setCenter] = useState(null);

  useEffect(() => {
    if (!enabled) {
      setCenter(null);
      return;
    }
    function onMouseMove(event) {
      setCenter(event.clientY);
    }
    function onKeyDown(event) {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      if (event.target.closest?.("input, textarea, select, button, a, [role='button'], [role='radio']")) return;
      event.preventDefault();
      setCenter((previous) => {
        const first = anchorRef.current
          ? anchorRef.current.getBoundingClientRect().top + lineHeight / 2
          : lineHeight / 2;
        if (previous === null) return first;
        const step = event.key === "ArrowDown" ? lineHeight : -lineHeight;
        return Math.min(window.innerHeight - lineHeight / 2, Math.max(lineHeight / 2, previous + step));
      });
    }
    window.addEventListener("mousemove", onMouseMove);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [enabled, lineHeight, anchorRef]);

  if (!enabled || center === null) return null;

  const half = lineHeight / 2;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40">
      <div className="absolute inset-x-0 top-0 bg-black/35" style={{ height: Math.max(0, center - half) }} />
      <div
        className="absolute inset-x-0 border-y-2"
        style={{
          top: center - half,
          height: lineHeight,
          borderColor: "var(--color-focus)",
          background: "color-mix(in srgb, var(--color-focus) 18%, transparent)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 bg-black/35" style={{ height: Math.max(0, window.innerHeight - center - half) }} />
    </div>
  );
}
