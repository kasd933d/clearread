import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
const GAP = 8;
const MARGIN = 16;

export default function GlossaryPopover({ item, anchor, onClose }) {
  const titleId = useId();
  const panelRef = useRef(null);
  const [position, setPosition] = useState(null);

  useLayoutEffect(() => {
    const place = () => {
      const rect = anchor.getBoundingClientRect();
      const panel = panelRef.current;
      const left = Math.max(MARGIN, Math.min(rect.left, window.innerWidth - panel.offsetWidth - MARGIN));
      const below = rect.bottom + GAP;
      const top =
        below + panel.offsetHeight > window.innerHeight - MARGIN
          ? Math.max(MARGIN, rect.top - panel.offsetHeight - GAP)
          : below;
      setPosition({ left, top });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [anchor]);

  // The popover is hidden until it has a position, so focus it once that is applied.
  const focusedRef = useRef(false);
  useEffect(() => {
    if (position !== null && !focusedRef.current) {
      focusedRef.current = true;
      panelRef.current?.focus();
    }
  }, [position]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose(true);
      }
    }
    function onPointerDown(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) onClose(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [onClose]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="fixed z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-surface p-6 shadow-2xl"
      style={{ top: position?.top ?? 0, left: position?.left ?? 0, visibility: position ? "visible" : "hidden" }}
    >
      <p id={titleId} className="display text-2xl mb-3">
        {item.term}
      </p>
      <p className="mb-4 text-ink-muted">{item.definition}</p>
      <button type="button" className="btn btn-secondary" onClick={() => onClose(true)}>
        Close
      </button>
    </div>
  );
}
