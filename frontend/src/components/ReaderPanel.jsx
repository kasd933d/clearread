import HighlightedText from "./HighlightedText";
import SpeechControls from "./SpeechControls";
import { LEVEL_LABELS } from "./LevelPicker";

function Skeleton() {
  return (
    <div aria-hidden="true" className="space-y-3">
      {[100, 92, 96, 70, 84, 55].map((width) => (
        <div key={width} className="skeleton h-6" style={{ width: `${width}%` }} />
      ))}
    </div>
  );
}

function Tabs({ activeTab, onChange }) {
  const tabs = [
    { id: "original", label: "Original" },
    { id: "simplified", label: "Simplified" },
  ];
  function onKeyDown(event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = tabs[(tabs.findIndex((tab) => tab.id === activeTab) + 1) % tabs.length];
    onChange(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  }
  return (
    <div role="tablist" aria-label="Show original or simplified text" className="mb-4 flex gap-3 md:hidden">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={`tab-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          aria-controls={`panel-${tab.id}`}
          tabIndex={activeTab === tab.id ? 0 : -1}
          className="chip"
          onClick={() => onChange(tab.id)}
          onKeyDown={onKeyDown}
        >
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
  );
}

function EmptyState({ children }) {
  return <p className="rounded-xl border border-dashed border-line p-4 text-ink-muted">{children}</p>;
}

export default function ReaderPanel({
  result,
  loading,
  activeTab,
  onTabChange,
  speech,
  headingRef,
  simplifiedTextRef,
  glossaryTarget,
  onGlossarySelect,
}) {
  const empty = !result && !loading;

  return (
    <section aria-labelledby="reader-title" className="panel space-y-6 reveal">
      <div className="section-label">
        <span className="counter">02</span> / Reader
      </div>
      <h2 id="reader-title" className="display text-4xl md:text-5xl">
        Reading view
      </h2>

      <Tabs activeTab={activeTab} onChange={onTabChange} />

      <div className="space-y-6 md:grid md:grid-cols-2 md:gap-6 md:space-y-0">
        <div
          role="tabpanel"
          id="panel-original"
          aria-labelledby="tab-original"
          className={activeTab === "original" ? "block" : "hidden md:block"}
        >
          <h3 className="mb-3 text-xl font-bold">Original</h3>
          {result ? (
            <p className="reader-text whitespace-pre-wrap">{result.original_text}</p>
          ) : (
            <EmptyState>Your original text will appear here.</EmptyState>
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-simplified"
          aria-labelledby="tab-simplified"
          className={activeTab === "simplified" ? "block" : "hidden md:block"}
        >
          <h3 ref={headingRef} tabIndex={-1} className="mb-3 text-xl font-bold">
            Simplified
          </h3>

          {loading && (
            <div className="space-y-3">
              <p className="text-ink-muted">Simplifying your text...</p>
              <Skeleton />
            </div>
          )}

          {empty && (
            <EmptyState>
              Your simplified text will appear here. Paste text or try a sample, choose a reading level, then select
              Simplify.
            </EmptyState>
          )}

          {result && !loading && (
            <div className="space-y-4">
              {result.demo_mode && (
                <div>
                  <span className="inline-block rounded-full border-2 border-current px-3 py-1 text-base font-bold">
                    Demo mode
                  </span>
                  <p className="mt-1 text-ink-muted">AI was not available, so this is a sample result.</p>
                </div>
              )}

              <p className="text-base text-ink-muted">
                Level: {LEVEL_LABELS[result.level] ?? result.level}. About {result.reading_time_sec} seconds to read.
              </p>

              <div ref={simplifiedTextRef}>
                <HighlightedText
                  text={result.simplified_text}
                  glossary={result.glossary}
                  activeRange={speech.activeRange}
                  openTerm={glossaryTarget?.item.term}
                  onSelect={onGlossarySelect}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {result && !loading && (
        <div className="space-y-6 border-t border-line pt-6">
          <section aria-labelledby="summary-title">
            <h3 id="summary-title" className="mb-3 text-xl font-bold">
              In short
            </h3>
            <ul className="reader-text list-disc space-y-2 pl-6">
              {result.summary.map((point, index) => (
                <li key={index}>{point}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="glossary-title">
            <h3 id="glossary-title" className="mb-1 text-xl font-bold">
              Words explained
            </h3>
            <p id="glossary-hint" className="mb-3 text-base text-ink-muted">
              Select an underlined word in the text, or a word below, to read its meaning.
            </p>
            {result.glossary.length === 0 ? (
              <p className="text-ink-muted">There are no difficult words to explain in this text.</p>
            ) : (
              <ul className="flex flex-wrap gap-3" aria-describedby="glossary-hint">
                {result.glossary.map((item) => (
                  <li key={item.term}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      aria-expanded={glossaryTarget?.item.term === item.term}
                      onClick={(event) => onGlossarySelect(item, event.currentTarget)}
                    >
                      {item.term}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <SpeechControls speech={speech} />
        </div>
      )}
    </section>
  );
}
