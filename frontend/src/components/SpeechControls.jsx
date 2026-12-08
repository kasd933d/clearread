export default function SpeechControls({ speech }) {
  const { supported, speaking, paused, rate, setRate, voices, voiceURI, setVoiceURI, play, pause, stop } = speech;
  if (!supported) {
    return (
      <section aria-labelledby="speech-title">
        <h3 id="speech-title" className="mb-2 text-xl font-bold">
          Read aloud
        </h3>
        <p className="text-ink-muted">Your browser does not support read-aloud text.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="speech-title">
      <h3 id="speech-title" className="mb-3 text-xl font-bold">
        Read aloud
      </h3>

      <div role="group" aria-labelledby="speech-title" className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn btn-primary"
          onClick={play}
          disabled={speaking && !paused}
        >
          {speaking && !paused ? "Playing" : paused ? "Resume" : "Play"}
        </button>
        <button type="button" className="btn btn-secondary" onClick={pause} disabled={!speaking || paused}>
          Pause
        </button>
        <button type="button" className="btn btn-secondary" onClick={stop} disabled={!speaking}>
          Stop
        </button>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="speech-rate" className="font-bold">
            Speed
          </label>
          <output htmlFor="speech-rate" className="tabular-nums">
            {rate.toFixed(1)}x
          </output>
        </div>
        <input
          id="speech-rate"
          type="range"
          className="range"
          min="0.5"
          max="1.5"
          step="0.1"
          value={rate}
          onChange={(event) => setRate(Number(event.target.value))}
        />
      </div>

      <div className="mt-2">
        <label htmlFor="speech-voice" className="mb-2 block font-bold">
          Voice
        </label>
        <select
          id="speech-voice"
          className="field"
          value={voiceURI}
          onChange={(event) => setVoiceURI(event.target.value)}
        >
          <option value="">Default voice</option>
          {voices.map((voice) => (
            <option key={voice.voiceURI} value={voice.voiceURI}>
              {voice.name} ({voice.lang})
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}
