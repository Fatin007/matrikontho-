# Matrikontho redesign: 4-sprint plan

Branch: `redesign_fa3`. This replaces the Streamlit app with:

| Part | Stack | Hosting | Folder |
|---|---|---|---|
| Frontend | Next.js (App Router, TypeScript), Tailwind | Vercel | `redesign/frontend/` |
| Backend | FastAPI (Python 3.12) | Railway (free plan) | `redesign/backend/` |
| Database and login | Supabase (Postgres + Auth, Row Level Security) | Supabase | migrations in `redesign/backend/supabase/migrations/` |

Scope: every feature the current app has, nothing new. The Streamlit app stays in the repo root and keeps working until Sprint 4 retires it.

## How the parts talk

```
Browser (Next.js on Vercel)
  ├── Supabase Auth (supabase-js): log in, get a session token
  └── FastAPI on Railway: every app call, with "Authorization: Bearer <token>"
        ├── checks the token (Supabase JWKS)
        ├── speech-to-text, extraction, triage, advice, SMS draft (existing Python modules)
        └── Supabase Postgres, as that user, so Row Level Security applies
```

- The browser never reads or writes database tables directly. It only logs in through Supabase and calls FastAPI.
- FastAPI uses the service-role key only for creating accounts and for routing a case to a health worker. Everything else runs as the logged-in user.

## Decisions already made

- **Reuse the Python logic.** `modules/asr.py`, `llm_extractor.py`, `dialect_terms.py`, `triage_engine.py`, `conversation.py`, `advice_generator.py`, `referral_sms.py`, the files in `data/` and their tests move to the backend unchanged. The risk rules are safety-critical and already tested, so they are not rewritten.
- **Login without SMS.** Mothers log in with phone and password, health workers with username and password. Each account is a Supabase email+password user. FastAPI builds the email from the role and phone/username and creates the user already confirmed, so no SMS or email provider is needed and nobody can choose their own role.
- **Health workers need approval.** A new health worker can log in only after an admin sets `profiles.approved = true` in Supabase. The demo worker (`demo` / `demo1234`) is approved from the start and can be switched off with `ALLOW_DEMO_WORKER=0`.
- **No local Whisper on Railway.** `faster-whisper` needs more memory than Railway's free plan gives. Speech-to-text on Railway uses ElevenLabs, then Gemini, then Groq. Local Whisper stays available for running the backend on a laptop.

## Features to carry over (checklist)

Login and accounts
- [ ] Mother: register and log in with phone + password (Bangla digits accepted)
- [ ] Health worker: register with profile (designation, hospital, area, phone), log in after approval
- [ ] Demo health worker account
- [ ] Log out

Mother screening flow
- [ ] Step 1: case info (gestational week, pregnancy stage, speaker, village, BP)
- [ ] Voice input: record in the browser, or upload a file; voice-reactive wave
- [ ] Typed input as the fallback
- [ ] Speech-to-text with engine fallback and the garbage-text filter
- [ ] Step 2: confirm detected symptoms as chips; one follow-up question at a time, answered by voice or text
- [ ] Step 3: risk result (HIGH / MODERATE / LOW / UNKNOWN) with reasons, "what you said → what we understood" panel, Bangla advice
- [ ] Step 4: referral facility, SMS preview, simulated send, save anonymised assessment
- [ ] Nearest hospital choice, ambulance and helpline numbers, emergency banner for high risk
- [ ] Send the case to a health worker (automatic routing by hospital, then area)
- [ ] "My records" list with status (BP taken, sent to doctor)
- [ ] Limitations page

Health worker
- [ ] Case list for their hospital/area, counts by risk, risk filter
- [ ] High risk: record BP and send to doctor
- [ ] Moderate risk: save phone follow-up note
- [ ] Assessment analytics and CSV export

Look and feel
- [ ] Plum theme, animated logo, split-stage layout (voice panel left, steps right), stepper
- [ ] Mobile first; Bangla font

Developer
- [ ] Debug panel (which speech/extraction engine ran, raw outputs, key status), only in development

## Sprint 1 (done): Foundations and login

Goal: both apps deployed, and a user can register, log in and log out.

Backend
- FastAPI project in `redesign/backend/`: `app/main.py`, settings from environment variables, `/health` endpoint, CORS limited to `CORS_ORIGINS`.
- Copy the reusable modules, `data/` and their tests. Remove Streamlit imports from them (`secret_check.py` and the `st.secrets` lookups become plain environment variables). All copied tests pass.
- Supabase migration: `profiles`, `care_cases`, `assessments`, indexes, Row Level Security policies, the `is_approved_worker()` helper.
- Token check: a FastAPI dependency that verifies the Supabase token and loads the user's profile.
- Endpoints: `POST /auth/register/mother`, `POST /auth/register/health-worker`, `GET /me`. Demo worker created at startup.
- Dockerfile or Railway config; deploy to Railway.

Frontend
- Next.js app in `redesign/frontend/` with TypeScript, Tailwind, the theme colours and logo from `assets/`.
- Supabase client, login and register pages for both roles, protected routes, log out.
- API client that adds the session token to every FastAPI call.
- Deploy to Vercel.

Done when: on the live Vercel URL, a mother registers and logs in; a new health worker sees "waiting for approval" until approved in Supabase; the demo worker logs in.

## Sprint 2 (done): Mother screening flow

Goal: a mother goes from voice to risk result on the live site.

Backend
- `POST /screening/transcribe`: audio upload → text, engine used, garbage-text flag.
- `POST /screening/extract`: text + case info → symptoms (Gemini, keyword fallback, dialect net).
- `POST /screening/follow-up`: next question, and applying an answer to the symptom set.
- `POST /screening/assess`: confirmed symptoms + case info → risk, reasons, advice, SMS draft.
- Limits on upload size and on AI calls per user, so free API quotas are not burned.

Frontend
- Split-stage layout and stepper.
- Big mic button with `MediaRecorder`, live wave from the microphone level, upload and typed fallbacks.
- Case info form, symptom chips, follow-up question (voice or text), result card, "what you said" panel, advice.
- Limitations page.

Done when: the synthetic cases in `data/demo_cases.json` give the same risk level on the new site as on the Streamlit app.

## Sprint 3 (done): Referral, cases and the health worker side

Goal: the full loop from mother to health worker to doctor works.

Backend
- `POST /assessments` (save anonymised assessment), `GET /assessments`, `GET /assessments/export.csv`.
- `POST /cases` (save case and route it to a health worker), `GET /cases/mine`, `GET /cases` (health worker list), `PATCH /cases/{id}/bp`, `PATCH /cases/{id}/follow-up`.
- Hospital list endpoint (from the current `NEARBY_HOSPITALS`).

Frontend
- Referral step: facility choice, SMS preview, simulated send, save.
- Hospital choice, ambulance and helpline numbers, high-risk emergency banner, "send to health worker", "my records".
- Health worker dashboard: counts, filter, case cards, BP + doctor form, follow-up form, analytics table, CSV download.

Done when: a mother's high-risk case appears for the matching health worker, the worker records BP and sends it to a doctor, and the mother sees the new status.

## Sprint 4: Hardening and switch-over

Goal: safe enough to demo to judges, and the old app retired.

- Tests for access rules against a test Supabase project: a mother cannot read another mother's case; an unapproved health worker cannot read any case; a worker cannot change a case's risk level.
- Error and loading states for every call; a clear message when an AI service is down (keyword fallback still works).
- Mobile and accessibility pass: tap targets, contrast, screen-reader labels on the mic and chips.
- Structured logs with a request ID on the backend; Railway and Vercel logs checked.
- Debug panel, development only.
- Docs: README (stack, live URLs, demo login), DEPLOYMENT (Vercel, Railway, Supabase, env vars), PRIVACY (data now in Supabase), CLINICAL_SAFETY unchanged.
- Remove the Streamlit app (`app.py`, `ui/`, root `modules/`) once the new site matches it.

Done when: every box in the feature checklist is ticked on the live site, and `DEMO_SCRIPT.md` runs end to end on it.

## Environment variables

Templates: `redesign/backend/.env.example` and `redesign/frontend/.env.example`. On Railway and Vercel, set the same names in each project's environment settings. Never commit a real `.env`.

## Risks

- **Railway free plan** has little memory and may sleep when idle; the first request after a sleep is slow. Check the current free-plan limits before Sprint 1 ends.
- **Supabase free projects pause** after a week without activity; resume them from the dashboard before a demo.
- **Microphone on iPhone Safari** records a different audio format; Sprint 2 must test it on a real phone.
- **AI quotas**: Gemini and ElevenLabs free tiers have daily limits; per-user limits in Sprint 2 protect them.
