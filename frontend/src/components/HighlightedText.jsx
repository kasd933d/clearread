import { memo, useMemo } from "react";

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function isActive(token, activeRange) {
  return Boolean(activeRange) && token.start < activeRange.end && token.end > activeRange.start;
}

/** Words wrapped in spans so the word being read aloud can be highlighted. */
function Words({ text, offset, activeRange }) {
  const output = [];
  const pattern = /\S+/g;
  let last = 0;
  let match;
  let key = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) output.push(text.slice(last, match.index));
    const start = offset + match.index;
    output.push(
      <span key={key} className={isActive({ start, end: start + match[0].length }, activeRange) ? "speech-word-active" : undefined}>
        {match[0]}
      </span>,
    );
    key += 1;
    last = match.index + match[0].length;
  }
  output.push(text.slice(last));
  return output;
}

function GlossaryWord({ part, activeRange, open, onSelect }) {
  return (
    <button
      type="button"
      className="glossary-term"
      aria-expanded={open}
      onClick={(event) => onSelect({ term: part.term, definition: part.definition }, event.currentTarget)}
    >
      <Words text={part.text} offset={part.start} activeRange={activeRange} />
    </button>
  );
}

function PlainText({ part, activeRange }) {
  return <Words text={part.text} offset={part.start} activeRange={activeRange} />;
}

function HighlightedText({ text, glossary, activeRange, openTerm, onSelect }) {
  const parts = useMemo(() => {
    if (!glossary.length) return [{ type: "text", text, start: 0 }];
    const terms = glossary.map((item) => escapeRegExp(item.term)).sort((a, b) => b.length - a.length);
    const pattern = new RegExp(`\\b(?:${terms.join("|")})\\b`, "gi");
    const definitions = new Map(glossary.map((item) => [item.term.toLowerCase(), item.definition]));
    const result = [];
    let last = 0;
    let match;
    while ((match = pattern.exec(text))) {
      if (match.index > last) result.push({ type: "text", text: text.slice(last, match.index), start: last });
      result.push({
        type: "glossary",
        text: match[0],
        start: match.index,
        term: match[0],
        definition: definitions.get(match[0].toLowerCase()),
      });
      last = match.index + match[0].length;
    }
    if (last < text.length) result.push({ type: "text", text: text.slice(last), start: last });
    return result;
  }, [text, glossary]);

  return (
    <p className="reader-text whitespace-pre-wrap">
      {parts.map((part, index) =>
        part.type === "glossary" ? (
          <GlossaryWord
            key={index}
            part={part}
            activeRange={activeRange}
            open={Boolean(openTerm) && openTerm.toLowerCase() === part.term.toLowerCase()}
            onSelect={onSelect}
          />
        ) : (
          <PlainText key={index} part={part} activeRange={activeRange} />
        ),
      )}
    </p>
  );
}

export default memo(HighlightedText);
