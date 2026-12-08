import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { LEVEL_LABELS } from "./LevelPicker";

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function HistoryDrawer({ onClose, onOpenDocument, announce }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [pendingId, setPendingId] = useState(null);
  const panelRef = useRef(null);
  const headingRef = useRef(null);

  const load = useCallback(async () => {
    setItems(null);
    setError("");
    try {
      setItems(await api.listDocuments());
    } catch (err) {
      setItems([]);
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
    headingRef.current?.focus();
  }, [load]);

  function onKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = panelRef.current.querySelectorAll(
      "button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function handleOpen(item) {
    setPendingId(item.id);
    const message = await onOpenDocument(item.id);
    setPendingId(null);
    if (message) setError(message);
  }

  async function handleDelete(item) {
    const index = items.findIndex((candidate) => candidate.id === item.id);
    const neighbour = items[index + 1] ?? items[index - 1] ?? null;
    setPendingId(item.id);
    try {
      await api.deleteDocument(item.id);
      setItems(await api.listDocuments());
      setError("");
      announce("Document deleted.");
      requestAnimationFrame(() => {
        const target = neighbour
          ? panelRef.current?.querySelector(`[data-open-id="${neighbour.id}"]`)
          : null;
        (target ?? headingRef.current)?.focus();
      });
    } catch (err) {
      setError(err.message);
      announce(err.message);
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-border bg-surface shadow-2xl"
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border p-6">
          <div>
            <div className="section-label mb-2">
              <span className="counter">04</span> / Archive
            </div>
            <h2 id="history-title" ref={headingRef} tabIndex={-1} className="display text-3xl">
              History
            </h2>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <p className="text-base text-ink-muted">Your last 10 simplifications, newest first.</p>

          {items === null && !error && (
            <div aria-hidden="true" className="space-y-3">
              {[100, 88, 94, 76].map((width) => (
                <div key={width} className="skeleton h-16" style={{ width: `${width}%` }} />
              ))}
            </div>
          )}

          {error && (
            <div role="alert" className="space-y-3 rounded-xl border-2 border-danger bg-danger-bg p-4">
              <p className="font-bold text-danger">{error}</p>
              <button type="button" className="btn btn-secondary" onClick={load}>
                Try again
              </button>
            </div>
          )}

          {items !== null && items.length === 0 && !error && (
            <p className="rounded-xl border border-dashed border-line p-4 text-ink-muted">
              No saved simplifications yet. Your results will appear here.
            </p>
          )}

          {items !== null && items.length > 0 && (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-line p-3"
                >
                  <button
                    type="button"
                    data-open-id={item.id}
                    className="min-h-[44px] flex-1 rounded-xl text-left"
                    onClick={() => handleOpen(item)}
                  >
                    <span className="block font-bold">{item.preview}</span>
                    <span className="text-base text-ink-muted">
                      {LEVEL_LABELS[item.level] ?? item.level}. {formatDate(item.created_at)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    aria-label={`Delete document from ${formatDate(item.created_at)}`}
                    disabled={pendingId !== null}
                    onClick={() => handleDelete(item)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
