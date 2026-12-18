# Privacy

This is a hackathon prototype. Use made-up patient details only.

## What leaves the phone

- **Voice recordings** go to the API and on to the speech-to-text and AI services (Groq, ElevenLabs, Google Gemini). The API keeps them in memory for the request and does not save them. Each provider's own data terms apply.
- **Typed or transcribed text** goes to the same AI services for symptom extraction.
- **Her location** (from the phone or tapped on the map) sorts hospitals by distance in the browser. It is sent and saved only with a case she sends, and only if she leaves "আমার লোকেশন স্বাস্থ্যকর্মীকে পাঠান" ticked. To fill in the address, the API sends the point (rounded to about 10 m) to OpenStreetMap's Nominatim service; her IP and name are not sent, and the API does not save the point. The map images come from OpenStreetMap's tile servers, which see her IP address and the area she is looking at. "ম্যাপে পথ দেখুন" opens Google Maps with the hospital's location only.

## What is stored

Everything is in the Supabase project's Postgres database, which Supabase encrypts at rest. Nothing is stored until someone presses a save button.

| Table | What | Saved when |
|---|---|---|
| `profiles` | Name, role, phone, and for health workers their designation, hospital and area | The account is created |
| `care_cases` | Mother's name, phone, pregnancy week, location (place name, and her map point if she shares it), risk, symptoms, what she said, chosen hospital; later the BP, doctor and follow-up notes | She presses "রেকর্ড সেভ করে স্বাস্থ্যকর্মীর কাছে পাঠান" |
| `screenings` | Her own history: what she said, symptoms, risk, reasons, advice, pregnancy week, village | Automatically, each time she runs an assessment |
| `assessments` | Risk, reasons, symptoms, what she said, village, referral SMS text. No name. | Someone presses "অ্যানোনিমাইজড রেকর্ড সংরক্ষণ করুন" |

The `assessments` record has no name, but what she said and the village can still identify her. Treat it as personal data.

Passwords are held by Supabase Auth, hashed. Logins use an internal address (`mother.<phone>@users.matrikontho.local`); no email or SMS is sent.

## Who can see what

The database enforces these rules itself (Row Level Security), so they hold even if the API has a bug:

- A mother sees only her own profile, her own cases and her own screening history. Health workers cannot see her history, only the cases she sends.
- An approved health worker sees and updates cases, and reads the assessment log. They can change only the BP, doctor and follow-up fields, never the risk level.
- A health worker who is not yet approved sees nothing.
- Nobody can edit their own profile, give themselves a role, or approve themselves.
- The API's service key (Railway only) can do everything. It is used to create accounts and to find a health worker for a new case.

`backend/tests/test_live_rls.py` checks these rules against a real project.

## Not done yet

There is no automatic deletion, no way for a mother to delete her data herself, no consent screen, and no audit log. A health worker can export the assessment log as CSV. All of these are needed, along with data-processing agreements with the AI providers, before any real patient uses it.
