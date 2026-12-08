import { useId, useRef } from "react";

export const LEVELS = [
  { value: "easy", label: "Easy", hint: "for about age 8" },
  { value: "simple", label: "Simple", hint: "for about age 12" },
  { value: "standard", label: "Standard", hint: "clear but complete" },
];

export const LEVEL_LABELS = Object.fromEntries(LEVELS.map((level) => [level.value, level.label]));

/** Radio group for 2 to 5 short options: arrow keys move focus and selection. */
export function RadioGroup({ label, options, value, onChange }) {
  const labelId = useId();
  const buttons = useRef([]);

  function onKeyDown(event) {
    const current = options.findIndex((option) => option.value === value);
    let next = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (current + 1) % options.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
      next = (current - 1 + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    if (next === null) return;
    event.preventDefault();
    onChange(options[next].value);
    buttons.current[next]?.focus();
  }

  return (
    <div>
      <div id={labelId} className="mb-2 font-bold">
        {label}
      </div>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-3" onKeyDown={onKeyDown}>
        {options.map((option, index) => (
          <button
            key={option.value}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            tabIndex={option.value === value ? 0 : -1}
            className="chip"
            onClick={() => onChange(option.value)}
          >
            <span>{option.label}</span>
            {option.hint && <span className="text-base">{option.hint}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function LevelPicker({ value, onChange }) {
  return <RadioGroup label="Reading level" options={LEVELS} value={value} onChange={onChange} />;
}
