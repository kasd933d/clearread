# PRD: ClearRead — Plain-Language Reading Companion
**Hackathon:** Hack4Service: AccessHack | **SDGs:** 10 (Reduced Inequalities), 4 (Quality Education) | **Builder:** Solo | **IDE:** Qoder

> **Instructions for Qoder:** Read this whole file before writing code. Build ONLY the MVP in Section 4. Do not add features, auth, or libraries not listed. Follow the file structure in Section 5 exactly. Build module-by-module using the prompts in Section 9.

---

## 1. Project Overview & Problem Statement
**One-liner:** Paste any confusing text. ClearRead rewrites it in plain language, explains hard words, reads it aloud with highlighting, and displays it in a reader tuned to the user's own accessibility needs.

**Problem:** Over 1 billion people live with a disability, and roughly 15–20% of people are dyslexic or have other reading differences. Millions more are ADHD, low-literacy or non-native readers. Critical documents (medical instructions, legal letters, government forms, bank notices) are written in complex language and shown in rigid layouts. People miss benefits, misread medication instructions and sign things they don't understand.

**Solution:** A free web app that (1) simplifies text with AI at 3 reading levels, (2) gives a 3-bullet summary and a click-to-define glossary, (3) offers a reader with dyslexia-friendly fonts, spacing, high-contrast themes, a focus ruler and reduced motion, and (4) reads text aloud with word-by-word highlighting.

**SDG alignment:** SDG 10 (equal access to information), SDG 4 (inclusive, equitable education), supporting SDG 3 (understanding health instructions).

**Success criteria for demo:** A judge pastes a dense legal paragraph, gets a simplified version in under 5 seconds, toggles dyslexia mode and high contrast, and hears it read aloud with highlighted words. Everything works by keyboard alone.

---

## 2. Target Audience & Accessibility Goals
**Users:**
1. People with dyslexia
2. People with ADHD or attention difficulties
3. People with low vision (high contrast, large text)
4. Non-native speakers and low-literacy readers
5. Older adults reading official letters

**Accessibility requirements (non-negotiable):**
- WCAG 2.2 AA minimum: text contrast ≥ 4.5:1 (7:1 in High Contrast theme), touch targets ≥ 44×44px.
- 100% keyboard operable. Visible focus ring (3px) on every interactive element. Logical tab order. No keyboard traps.
- A "Skip to main content" link as the first focusable element.
- Semantic HTML: `header`, `nav`, `main`, `section`, `button`, `label`. Never use `div` as a button.
- ARIA: `aria-label` on icon-only buttons, `aria-live="polite"` region for status messages (loading, errors, "Simplified!"), `aria-pressed` on toggles, `role="radiogroup"` for level and theme pickers.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`. Provide an in-app Reduce Motion toggle.
- Never convey meaning by color alone. Every form field has a visible label. Error messages are text, not just red borders.
- Page has `lang="en"` and one `h1`. Heading levels do not skip.
- Settings persist in `localStorage` (key: `clearread_settings`).

---

## 3. Tech Stack
| Layer | Choice |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS 3 |
| State | React Context + `useReducer` (no Redux) |
| Backend | Python 3.11 + FastAPI + Uvicorn |
| DB | SQLite via SQLAlchemy 2.0 (file: `backend/clearread.db`) |
| AI | Google Gemini API via `google-genai` SDK. Model name from env `GEMINI_MODEL` (default `gemini-2.5-flash`). Key from env `GEMINI_API_KEY`. |
| Speech | Browser Web Speech API (`speechSynthesis`; optional `SpeechRecognition` for dictation) |
| Fonts | Atkinson Hyperlegible (default), Lexend (dyslexia-friendly), and system sans-serif via Google Fonts |
| Hosting | Frontend: Vercel. Backend: Render (free). |

No other UI libraries. Icons: inline SVG or `lucide-react` only.

---

## 4. Core Features (MVP ONLY)

### F1. Text Input
- Large labeled textarea ("Paste the text you want to understand"), max 6000 characters with live counter (announced politely to screen readers at 90%).
- Buttons: **Try a sample** (cycles 3 built-in samples: medical, legal, government), **Clear**, **🎤 Dictate** (hidden if `SpeechRecognition` unsupported).
- Level picker (radio group): **Easy** (age ~8), **Simple** (age ~12, default), **Standard** (clear but complete).
- Primary button **Simplify**.

### F2. AI Simplification
- Calls `POST /api/simplify`. Shows skeleton loader and a live-region message "Simplifying your text…".
- Result contains: simplified text, 3-bullet summary, glossary (term + plain definition), and reading-time estimate.
- If the API fails or the key is missing, the backend returns **Demo Mode** content (canned result for the sample texts, or a rule-based fallback). The UI shows a small badge: "Demo mode".

### F3. Accessible Reader View
Side-by-side on desktop (Original | Simplified), tabbed on mobile. Glossary words in the simplified text are rendered as buttons; click or press Enter to open a small popover with the definition (Esc closes, focus returns).

### F4. Accessibility Toolbar (always visible, collapsible)
- Font family: Atkinson Hyperlegible / Lexend / System
- Font size: 16–32px slider (step 2)
- Line spacing: 1.5 / 1.8 / 2.2
- Letter spacing: Normal / Wide
- Theme (radio group): Light, Dark, High Contrast (yellow on black), Sepia
- Toggles: **Focus Ruler** (highlights the current line under the mouse or arrow keys), **Reduce Motion**
- **Reset to defaults** button

### F5. Read Aloud
- Play / Pause / Stop buttons. Speed 0.5×–1.5×. Voice select (from `speechSynthesis.getVoices()`).
- Current word highlighted using `boundary` events. If boundary events are unsupported, fall back to sentence-level highlight.

### F6. History
- Last 10 simplifications saved in SQLite and listed in a sidebar drawer. Click to reload. Delete button per item. (No login. Single shared demo user.)

### Explicitly OUT of scope
Authentication, file/URL/PDF import, translation, payments, user accounts, OCR, multi-language UI.

### Main user flow
1. Open app → skip link → paste text (or click sample) → choose level → click Simplify.
2. Hear "Simplifying…" (live region) → result appears; focus moves to the result heading.
3. Adjust toolbar (font, theme) → click Play to hear it with word highlighting.
4. Click an underlined glossary word → popover definition.
5. Reopen an earlier result from History.

---

## 5. File & Folder Structure
```
clearread/
├── PRD.md
├── README.md
├── .gitignore
├── backend/
│   ├── requirements.txt
│   ├── .env.example
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py            # FastAPI app, CORS, routers
│   │   ├── config.py          # env loading
│   │   ├── database.py        # engine, SessionLocal, Base
│   │   ├── models.py          # SQLAlchemy Document model
│   │   ├── schemas.py         # Pydantic models
│   │   ├── routers/
│   │   │   ├── simplify.py    # POST /api/simplify
│   │   │   └── documents.py   # GET/DELETE history
│   │   └── services/
│   │       ├── gemini.py      # Gemini call + JSON parsing
│   │       └── fallback.py    # Demo Mode logic + sample outputs
│   └── tests/
│       └── test_api.py
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── index.html
    ├── .env.example           # VITE_API_URL
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── context/SettingsContext.jsx
        ├── api/client.js
        ├── data/samples.js
        ├── hooks/
        │   ├── useSpeech.js
        │   └── useDictation.js
        └── components/
            ├── SkipLink.jsx
            ├── Header.jsx
            ├── InputPanel.jsx
            ├── LevelPicker.jsx
            ├── ReaderPanel.jsx
            ├── HighlightedText.jsx
            ├── GlossaryPopover.jsx
            ├── Toolbar.jsx
            ├── SpeechControls.jsx
            ├── HistoryDrawer.jsx
            ├── LiveRegion.jsx
            └── FocusRuler.jsx
```

---

## 6. Database Schema
**Table `documents`**
| Column | Type | Notes |
|---|---|---|
| id | INTEGER PK autoincrement | |
| original_text | TEXT NOT NULL | |
| simplified_text | TEXT NOT NULL | |
| level | VARCHAR(10) NOT NULL | `easy` / `simple` / `standard` |
| summary | TEXT NOT NULL | JSON array of strings |
| glossary | TEXT NOT NULL | JSON array of `{term, definition}` |
| reading_time_sec | INTEGER NOT NULL | |
| demo_mode | BOOLEAN NOT NULL default false | |
| created_at | DATETIME default now | |

Keep only the newest 10 rows (delete older ones after each insert).

---

## 7. API Endpoints
Base URL: `/api`. All responses are JSON. Enable CORS for `FRONTEND_ORIGIN` (env) and `http://localhost:5173`.

### `GET /api/health`
Response `200`: `{ "status": "ok" }`

### `POST /api/simplify`
Request:
```json
{ "text": "string (1-6000 chars)", "level": "easy | simple | standard" }
```
Response `200`:
```json
{
  "id": 12,
  "original_text": "...",
  "simplified_text": "...",
  "level": "simple",
  "summary": ["point 1", "point 2", "point 3"],
  "glossary": [{ "term": "deductible", "definition": "The amount you pay first before insurance helps." }],
  "reading_time_sec": 45,
  "demo_mode": false,
  "created_at": "2026-12-07T10:00:00Z"
}
```
Errors: `422` (empty or too long text: `{ "detail": "Text must be 1-6000 characters." }`), never `500` for AI failure. On Gemini failure or missing key, return `200` with `demo_mode: true`.

**Gemini prompt rules (in `services/gemini.py`):** System instruction: "You are a plain-language editor for people with reading difficulties. Rewrite the text at the requested level. Use short sentences, common words, active voice. Keep every important fact, number, date and warning. Never invent information. Return ONLY valid JSON matching: {simplified_text, summary (exactly 3 strings), glossary (max 6 items of {term, definition}; terms must appear verbatim in simplified_text)}." Use `response_mime_type="application/json"`. Parse defensively; strip code fences; on parse error use fallback.

### `GET /api/documents`
Response `200`: `[{ "id": 12, "preview": "first 80 chars of original", "level": "simple", "created_at": "..." }]` (newest first, max 10)

### `GET /api/documents/{id}`
Response `200`: same object as the simplify response. `404`: `{ "detail": "Not found" }`

### `DELETE /api/documents/{id}`
Response `204` no body. `404` if missing.

---

## 8. UI/UX Design Guidelines
**Vibe:** calm, warm, trustworthy, uncluttered. Generous whitespace, rounded corners (12px), no animations that can't be disabled.

**Themes (CSS variables on `<html data-theme="...">`):**
| Theme | Background | Surface | Text | Primary | Focus ring |
|---|---|---|---|---|---|
| Light | `#FAFAF7` | `#FFFFFF` | `#1F2933` | `#2F5DA8` | `#F59E0B` |
| Dark | `#121A24` | `#1B2633` | `#EAF0F6` | `#7FB0FF` | `#FBBF24` |
| High Contrast | `#000000` | `#000000` | `#FFFF00` | `#00FFFF` | `#FFFFFF` |
| Sepia | `#F4ECD8` | `#FBF5E6` | `#433422` | `#8A5A2B` | `#1D4ED8` |

Verify contrast of every text/background pair ≥ 4.5:1.

**Typography:** Default Atkinson Hyperlegible; headings 700 weight; body 18px minimum default; max line length 70 characters (`max-w-prose`); left-aligned text only (no justified).

**Layout:** Header (logo + "History" button + "Accessibility" toggle) → Input panel → Reader panel (two columns ≥ 1024px, tabs below) → Toolbar as a right-side panel on desktop and a bottom sheet on mobile. Mobile-first. Test at 320px width and 200% zoom without horizontal scroll.

**Components:** Buttons have visible text, not icon-only (icon-only ones need `aria-label`). Loading: skeleton blocks, not spinners alone. Use `sr-only` Tailwind class for hidden-but-readable labels.

**Branding:** Name "ClearRead", tagline "Understand anything." Simple logo: a magnifier over lines of text (inline SVG).

---

## 9. Step-by-Step Build Prompts for Qoder
Give these to Qoder **one at a time**. Run and verify after each.

### Prompt 1 — Backend
> Read PRD.md fully. Create the `backend/` folder exactly as in Section 5. Implement FastAPI with SQLAlchemy (SQLite), the `documents` model from Section 6, Pydantic schemas, and all endpoints in Section 7. Implement `services/gemini.py` using the `google-genai` SDK with the prompt rules in Section 7 and `services/fallback.py` returning demo-mode output (a rule-based simplifier that splits long sentences, plus canned outputs for the 3 sample texts). Never let AI errors produce a 500. Enable CORS. Keep only the newest 10 documents. Add `requirements.txt`, `.env.example`, and 4 pytest tests in `tests/test_api.py` (health, simplify with fallback, list, delete). Run the tests and the server on port 8000 and show me the curl commands to test it.

### Prompt 2 — Frontend core and simplify flow
> Read PRD.md. Create the `frontend/` Vite + React + Tailwind project per Section 5. Implement `SettingsContext` (with localStorage persistence and the 4 CSS-variable themes from Section 8), `api/client.js`, `SkipLink`, `Header`, `LiveRegion`, `InputPanel`, `LevelPicker`, `ReaderPanel`, `HighlightedText`, and `data/samples.js` (3 realistic samples: medical, legal, government). Wire the Simplify flow end to end (loading skeletons, error text, demo-mode badge, focus moves to the result heading). Follow every accessibility rule in Section 2. Use `VITE_API_URL`. Do not build the toolbar or speech yet.

### Prompt 3 — Accessibility toolbar, glossary, and speech
> Read PRD.md. Add `Toolbar` (all controls in F4, applying settings via CSS variables and classes on the root element), `FocusRuler`, `GlossaryPopover` (glossary terms are real buttons, Esc closes, focus returns to the trigger), `SpeechControls` and `useSpeech` (Web Speech API with word highlighting through `boundary` events and a sentence-level fallback; play/pause/stop, speed, voice select), and `useDictation` (hidden if unsupported). Honor `prefers-reduced-motion`. Verify the whole app is operable with keyboard only.

### Prompt 4 — History, polish, accessibility audit, deploy
> Read PRD.md. Add `HistoryDrawer` (list/open/delete via the API, focus trapped while open, Esc closes). Then run a full accessibility pass: check contrast for all four themes, heading order, labels, aria attributes, focus order, 320px and 200% zoom layouts, and fix every issue. Add a `README.md` with: project description, setup steps, env vars, demo script (60 seconds), and an Accessibility Statement listing the WCAG criteria met. Add deploy instructions for Vercel (frontend) and Render (backend start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`). Finally, list any remaining bugs or untested paths.

---

## 10. Demo Script (60–90 seconds)
1. "Meet Maria. She just received this insurance letter." Click **Try a sample**.
2. Click **Simplify** → show the plain-language result, summary and glossary.
3. Click a glossary word → definition.
4. Toggle **Lexend font + wider spacing**, switch to **High Contrast**.
5. Press **Play** → words highlight as they're read.
6. Show the keyboard-only flow (Tab through everything) and mention the WCAG AA contrast.
7. Close with the impact: "1 in 5 people read differently. ClearRead makes every document readable for them."

## 11. Definition of Done
- All endpoints return the documented formats. App works with and without a Gemini key.
- No console errors. Lighthouse Accessibility score ≥ 95 (and axe DevTools shows zero critical issues).
- Deployed on Vercel and Render, with the README and a screenshot set (4 themes, mobile view).
