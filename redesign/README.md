# মাতৃকণ্ঠ (Matrikontho)

A pregnant woman describes her symptoms by voice, in her own Bangla dialect. Matrikontho turns that into a list of danger signs, asks one follow-up question at a time, and gives a screening priority (high, moderate, low) with advice. She can send the record to a health worker, who measures her blood pressure and refers her to a doctor.

It is a screening aid, not a diagnosis. The risk level comes from fixed rules in `backend/data/clinical_rules.json`, not from the AI. See [CLINICAL_SAFETY.md](../CLINICAL_SAFETY.md).

**Live site:** https://matrikontho.vercel.app · **API:** https://api-production-8d6ffda5.up.railway.app

Mothers register with a phone number and password. Health workers register with a username and can log in once an admin approves them. Use made-up details only.

## How it works

| Part | Stack | Hosted on |
|---|---|---|
| `frontend/` | Next.js 16, React 19, Tailwind CSS 4 | Vercel |
| `backend/` | FastAPI (Python 3.12) | Railway (Docker) |
| Database and login | Supabase Postgres and Auth, with Row Level Security | Supabase |
| Speech-to-text | Groq Whisper, then ElevenLabs Scribe, then Gemini | external APIs |
| Symptom extraction | Gemini (it also listens to the recording), then Groq, then keyword rules | external APIs |
| Map and hospital list | Leaflet with OpenStreetMap tiles; 331 government facilities from OpenStreetMap | OpenStreetMap |

1. The mother records her voice in the browser. The backend turns it into text.
2. The backend extracts symptoms. If every AI service is down, keyword rules still work.
3. She confirms or corrects the symptoms and answers follow-up questions.
4. The backend applies the rules and returns the risk level and advice. It recomputes the risk every time it saves a case, so the browser cannot change it.
5. She finds the nearest government hospital: from her phone's location, or by tapping her place on the map. If she agrees, her map point goes with the case so the health worker can open it in Google Maps.
6. She sends the case. The backend routes it to an approved health worker: one at her chosen hospital, otherwise in her area, otherwise any.
7. The health worker records BP, sends the case to a doctor, or writes a phone follow-up note. The mother sees the new status.

The hospital list (`backend/data/hospitals.json`) has upazila health complexes, district and general hospitals, government medical college hospitals and Mother and Child Welfare Centres, with coordinates from OpenStreetMap (© OpenStreetMap contributors, ODbL), December 2026. `backend/scripts/build_hospitals.py` rebuilds it. OpenStreetMap does not have every upazila health complex, and a point can be off: check a hospital before relying on it. Distances are straight-line, not by road.

The browser signs in with Supabase directly but never reads or writes tables itself: every data call goes through the API, which runs it as the signed-in user so the database's access rules apply.

## Run it locally

Needs Python 3.12 with [uv](https://docs.astral.sh/uv/), Node 20+, and a Supabase project with `backend/supabase/migrations/*.sql` run once.

```
cd backend
cp .env.example .env            # fill in the keys
uv sync
uv run uvicorn app.main:app --reload --env-file .env
```

```
cd frontend
cp .env.example .env.local      # Supabase URL, anon key, API URL (http://localhost:8000)
npm install
npm run dev                     # http://localhost:3000
```

## Tests

```
cd backend && uv run pytest                    # unit and API tests, no network
cd frontend && npm test && npm run lint
```

`backend/tests/test_live_rls.py` checks the database access rules against a real Supabase project. It is skipped unless you ask for it; see the file for the command.

32 tests copied from the Streamlit app (`test_asr.py`, `test_emergency_*.py`) fail on `main` too: they predate the Groq integration and were never updated.

## ESP32 risk light

`iot/esp32/` has firmware and a Wokwi circuit for three LEDs that flash each time someone presses "ঝুঁকি মূল্যায়ন করুন". See [iot/esp32/README.md](iot/esp32/README.md).

## More

- [DEPLOYMENT.md](DEPLOYMENT.md): Supabase, Railway and Vercel setup, environment variables.
- [PRIVACY.md](PRIVACY.md): what is stored, where, and who can see it.
- [PLAN.md](PLAN.md): the four-sprint redesign plan.
