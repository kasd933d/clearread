# ClearRead

**Understand anything.** Paste any confusing text and ClearRead rewrites it in plain language, explains hard words, reads it aloud with word-by-word highlighting, and displays it in a reader tuned to your own accessibility needs.

Built for Hack4Service: AccessHack (SDG 10 Reduced Inequalities, SDG 4 Quality Education).

## How it works

- **Simplify** at three reading levels (Easy, Simple, Standard) with a 3-point summary and a click-to-define glossary.
- **Accessible reader**: side-by-side original and simplified text, tabs on mobile.
- **Accessibility toolbar**: dyslexia-friendly fonts, text size, line and letter spacing, four themes (Light, Dark, High Contrast, Sepia), focus ruler and reduced motion.
- **Read aloud** with word highlighting, speed and voice controls.
- **History** of the last 10 simplifications.
- **Demo mode**: if no Gemini key is configured or the AI call fails, the app returns a rule-based sample result instead of an error.

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS 3 |
| Backend | Python 3.11+, FastAPI, Uvicorn |
| Database | SQLite through SQLAlchemy 2 |
| AI | Google Gemini through `google-genai` |
| Speech | Browser Web Speech API |

## Run locally

You need Python 3.11 or newer and Node.js 20.19 or newer.

1. **Backend**

   ```bash
   cd backend
   python -m venv .venv
   source .venv/Scripts/activate   # Windows Git Bash; use `.venv/bin/activate` on macOS or Linux
   pip install -r requirements.txt
   cp .env.example .env            # optional: add GEMINI_API_KEY
   uvicorn app.main:app --reload --port 8000
   ```

2. **Frontend** (new terminal)

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Open <http://localhost:5173>.

4. **Tests and build**

   ```bash
   cd backend && python -m pytest -q
   cd frontend && npm run build
   ```

## Environment variables

Never commit real keys. `.env` files are ignored by git.

| Variable | Where | Required | Description |
|---|---|---|---|
| `GEMINI_API_KEY` | backend | No | Gemini key. Without it the app runs in Demo mode. |
| `GEMINI_MODEL` | backend | No | Model name, default `gemini-2.5-flash`. |
| `FRONTEND_ORIGIN` | backend | In production | Frontend URL allowed by CORS, for example `https://clearread.vercel.app`. |
| `VITE_API_URL` | frontend | In production | Backend URL, for example `https://clearread-api.onrender.com`. Defaults to `http://127.0.0.1:8000`. |

`VITE_API_URL` is read when the frontend is built, so set it in the hosting dashboard before the first deploy.

## Deploy

### 1. Backend on Render

1. Push the project to GitHub (see below).
2. On Render, select **New** and **Blueprint**, then connect the repository. Render reads `render.yaml` at the project root.
3. When prompted, enter `GEMINI_API_KEY` (or leave it empty to run in Demo mode) and `FRONTEND_ORIGIN`, which is the Vercel URL from step 2.
4. Select **Apply**. The service starts with `uvicorn app.main:app --host 0.0.0.0 --port $PORT` and Render checks `/api/health`.
5. After deploy, open `https://<service>.onrender.com/api/health` and expect `{"status":"ok"}`.

To create the service by hand instead, use a **Web Service** with root directory `backend`, build command `pip install -r requirements.txt` and the same start command.

### 2. Frontend on Vercel

1. On Vercel, select **Add New Project** and import the same repository.
2. Set **Root Directory** to `frontend`. Vercel detects Vite and uses `npm run build` with output `dist`.
3. Add an environment variable `VITE_API_URL` set to the Render URL from step 1.
4. Select **Deploy**.
5. If `FRONTEND_ORIGIN` on Render does not match the final Vercel URL, update it and redeploy the backend.

With the Vercel CLI from the `frontend` folder: `vercel env add VITE_API_URL` then `vercel --prod`.

## Demo script (60 to 90 seconds)

1. "Meet Maria. She just received this insurance letter." Select **Try a sample**.
2. Select **Simplify** and show the plain-language result, summary and glossary.
3. Select a glossary word to show its definition.
4. Switch to **Lexend** with wider spacing, then to the **High Contrast** theme.
5. Select **Play** and show the words highlighting as they are read.
6. Tab through the page to show it works by keyboard alone.
7. "1 in 5 people read differently. ClearRead makes every document readable for them."

## Accessibility

ClearRead aims to meet WCAG 2.2 AA. It includes:

- Skip link, landmarks, one `h1` and a logical heading order.
- Full keyboard operation, a visible 3px focus ring and no keyboard traps.
- Focus moved into dialogs and definition popovers, `Escape` to close, focus returned to the trigger.
- Live regions for loading, success and error messages.
- `aria-pressed` toggles, `role="radiogroup"` pickers and labelled form fields.
- Text contrast of at least 4.5:1 in all four themes, and touch targets of at least 44 by 44px.
- Respect for `prefers-reduced-motion` and `prefers-color-scheme`, plus in-app Reduce Motion.
- Error messages as text, never colour alone.

Not yet checked with a screen reader or with Lighthouse and axe in a production build. Those checks are still to do.

## Known limits

- Render's free tier has an ephemeral disk, so saved history resets whenever the service restarts. It also sleeps after inactivity, so the first request can take up to a minute and may show the connection banner until it wakes.
- Word highlighting uses browser speech events. Browsers without them highlight whole sentences instead.
- Read aloud and dictation depend on the browser's voices and support.

## API

Base URL `/api`.

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Status check |
| POST | `/api/simplify` | Body `{ "text": "...", "level": "easy", "simple" or "standard" }` |
| GET | `/api/documents` | Last 10 simplifications, newest first |
| GET | `/api/documents/{id}` | One saved simplification |
| DELETE | `/api/documents/{id}` | Delete one saved simplification |
