# Deployment

Three free services: Supabase (database and login), Railway (API), Vercel (website). Set them up in this order, because each needs a URL from the one before.

## 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, paste and run each file in `backend/supabase/migrations/`, oldest first (`20261218000000_init.sql`, `20261218010000_screenings.sql`, `20261218020000_admin_role.sql`). They create the tables and the access rules.
3. From **Project Settings → API Keys** (the **Legacy API keys** tab on newer projects), copy the Project URL, the `anon` key and the `service_role` key.

Free projects pause after a week without use. Open the dashboard and resume the project before a demo.

### Admin and approving health workers

A health worker who registers cannot log in until an admin approves them. The admin logs in on the site by choosing **অ্যাডমিন**, and approves or blocks health workers there. The demo account `demo` is created and approved automatically when the API starts; set `ALLOW_DEMO_WORKER=0` to stop that.

Admins cannot register on the site. Create one from `backend/` with the service key:

```
set -a; . ./.env; set +a
ADMIN_PASSWORD='choose-one' uv run python -m app.create_admin 01XXXXXXXXX "নাম"
```

Without an admin, set `approved` to `true` on the worker's row in **Table Editor → profiles**.

## 2. Railway (API)

1. New project → **Deploy from GitHub repo** → this repository.
2. In the service settings, set **Root Directory** to `redesign/backend`. Railway finds the `Dockerfile`.
3. Under **Variables**, add:

| Variable | Value |
|---|---|
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_ANON_KEY` | Supabase `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `service_role` key. Secret: never put it in the frontend or in git. |
| `CORS_ORIGINS` | The Vercel URL, e.g. `https://matrikontho.vercel.app` (comma-separated if more than one) |
| `GEMINI_API_KEY` | Google AI Studio key |
| `GROQ_API_KEY` | Groq key (starts with `gsk_`) |
| `ELEVENLABS_API_KEY` | ElevenLabs key |

   Optional: `ASR_ORDER`, `EXTRACT_GEMINI_MODEL`, `ELEVENLABS_STT_MODEL`, `GROQ_STT_MODEL`, `ELEVENLABS_KEYTERMS`, `ALLOW_DEMO_WORKER`. See `backend/.env.example`.
4. Under **Networking**, generate a public domain. Check `https://<domain>/health` returns `{"ok":true}`.

The free plan may sleep when idle; the first request after that is slow. Open `/health` a minute before a demo.

**Logs:** every request is one line, `METHOD path status time`, tagged `rid=<id>`. The same ID is sent to the browser in the `X-Request-ID` header and shown in "server error" messages, so a user's error can be found in the Railway logs by searching for it.

## 3. Vercel (website)

1. New project → import this repository.
2. Set **Root Directory** to `redesign/frontend`. The framework preset is Next.js.
3. Under **Environment Variables**, add:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase `anon` key |
| `NEXT_PUBLIC_API_URL` | The Railway URL, without a trailing slash |

   `NEXT_PUBLIC_` values are built into the page and visible to anyone. Only these three belong there.
4. Deploy. If the Vercel URL differs from `CORS_ORIGINS` on Railway, update Railway and redeploy it.

## Check after deploying

1. Open the site, log in as `demo` / `demo1234`. The health worker dashboard opens.
2. In another browser, register a mother, record a short message, run the assessment and send the record.
3. Back in the dashboard, reload: the case is there. Record a BP and send it to the doctor.
4. Reload the mother's page: "আমার সংরক্ষিত রেকর্ড" shows the BP and the doctor.
5. Try the microphone on a phone too, including iPhone Safari, which records in a different format.
