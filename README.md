# WisprMD

Voice-first case-taking for clinicians, built for the Wispr Flow hackathon.
Speak naturally (with [Wispr Flow](https://wisprflow.ai)) and get a structured **SOAP Note** that you can correct and sign off by voice.

**Live demo: https://wisprmd.vercel.app/demo**

> Hackathon demo · synthetic data only · **not for clinical use**.

## Demo Tour

The [live link](https://wisprmd.vercel.app/demo) opens on `/demo` (signed-out visitors to any page land there too; `/login` is linked from it), with two Journeys:

- **Patient Journey**: opens on the locked Patient Screen. The Patient tells their story, is asked for their name and age if the story left them out, answers up to 3 Follow-up Questions, then **Continue as the doctor** (no PIN, in the demo only) opens the Doctor's Patients list, where the Doctor finds the Patient, opens their draft Consultation, and finishes, Reviews and signs.
- **Doctor Journey**: opens on the Patients list. The Doctor opens a Patient (Meera Iyer), starts a **New Case**, and finishes the Guided Session from Chief complaint on (her name, age and sex are already known), then a Voice Correction, the Review, any Red Flag, and Sign-off.

A small card coaches each Tour Step and moves on by itself once the step is done; **Say it for me** drops in a sample phrase as Wispr Flow would, so the tour works without Flow. Starting a Journey resets the demo data in that browser.

## Demo accounts and roles

This build has a **mock sign-in**: accounts and sessions live in `localStorage`, and passwords are stored in plain text. That is deliberate for the hackathon demo and is not authentication.

| Role | Email | Password | What they can do |
| --- | --- | --- | --- |
| **Admin** | `admin@wisprmd.demo` | `admin123` | Add Doctors and Staff, change roles, deactivate accounts, see clinic analytics, reset demo data. Cannot open clinical notes. |
| **Doctor** | `doctor@wisprmd.demo` | `doctor123` | Register Patients, run Consultations, sign their own notes, manage their own Memory. Cannot open another Doctor's notes. |
| **Staff** | `staff@wisprmd.demo` | `staff123` | Register Patients only. No clinical access. |

Sign in at `/login`, or use **Log out** in the header to switch accounts. The Patient Screen still uses the signed-in Doctor's PIN (default `1234`, change it in your profile). The capability matrix is in [`docs/design/roles-and-capabilities.md`](docs/design/roles-and-capabilities.md).

## What it does

- **Parser first, AI only when needed.** Speak in sections (“chief complaint…”, “HPI…”, “allergies…”, “plan…”) and your words go straight into those fields, verbatim, with **no AI call**. Vitals (“BP 150 over 95, pulse 104”) and patient details (“Rajesh Menon, 52 year old male”) are recognised too. Only the **Leftover**, the part nothing could place, goes to Gemini.
- **It learns how you talk.** Each AI call reports the lead-in phrases you used (“presenting with”, “on auscultation of”). They become **Learned Cues**, so next time they're parsed locally. Your clinical words (“crepitus”, “amlodipine 5 mg”) become **Locked Terms** that the AI may never reword. See and remove them on the **Memory** page; the app never changes them on its own.
- **Voice Corrections.** “Change allergies to sulfa drugs” replaces a field locally; other corrections (“actually it was two weeks ago”) go to the AI.
- **Review before Sign-off.** Saying “sign the note” runs one AI Review for Red Flags and Gaps. It re-runs only if the words changed (an edit to punctuation, spacing or letter case needs no new Review). Each Red Flag must be addressed in the plan or dismissed (“dismiss chest pain flag”), then “confirm” (or “yes”, “haan”, “theek hai” at the prompt) signs and locks the note. A “confirm” said while the Review runs signs as soon as it comes back clean. Every voice command phrase is a plain keyword list in `src/domain/voiceKeywords.ts` (no AI call): add a line there to teach a new one.
- Every field shows where it came from (**your words**, **AI** or **typed**), and the note shows how many AI calls the Consultation used.
- **Copy as text** and **Print / PDF**.

The AI never writes the Assessment or Plan itself (`docs/adr/0002-...`). Why the parser comes first: `docs/adr/0003-...`.

Wispr Flow is the only voice input: the app has no microphone of its own (`docs/adr/0001-...`). Without Flow, type or use **Load sample**. Try the samples in order: fully cued (0 AI calls), mixed (learns cues), Hindi/English narrative.

## Patient Narration

On a draft Consultation, **Hand to patient** opens a locked Patient Screen. The Patient tells their story in English or Hindi (via Wispr Flow), says "I'm done" / "बस, हो गया", answers up to 3 Follow-up Questions, and the Subjective section is drafted for you, marked *From patient* until you confirm it. Possible Problems appear in your guidance column only (ADR 0004). Your 4-digit PIN (default `1234`, change it in your profile) brings you back. The lock is in the app only: on a shared clinic device, also use the browser's kiosk or guided-access mode so the address bar is out of reach.

## Run it

```bash
npm install
cp .env.example .env.local   # then add your GEMINI_API_KEY
npm run dev
npm test                     # domain tests (Vitest)
```

Open http://localhost:3000 and sign in with one of the demo accounts. Data is kept in your browser (localStorage); **Reset demo data** (Admin only) restores the synthetic patients.

### Docker Compose

```bash
cp .env.example .env.local   # optional, but needed for AI features; add your GEMINI_API_KEY
docker compose up --build
```

Open http://localhost:3000. The key is read at runtime, so after editing `.env.local` run `docker compose up -d --force-recreate` (no rebuild). Set `APP_PORT` to change the host port, e.g. `APP_PORT=8080 docker compose up`. Because data lives in localStorage, the container needs no volume or database.

Deploying to Vercel: import the repo and set `GEMINI_API_KEY` as an environment variable (optionally `GEMINI_MODEL`).

## Project map

- `GLOSSARY.md`: the domain language (Clinician, Case, Consultation, SOAP Note, Gap, Red Flag, Sign-off…)
- `docs/design/roles-and-capabilities.md`: roles, capabilities and the demo account model
- `docs/adr/`: architectural decisions
- `src/domain/`: SOAP Note shape, Consultation rules (Gaps, Red Flags, Review, Sign-off), voice commands, samples
- `src/domain/roles.ts`: the capability matrix (`can`, `canOpenConsultation`)
- `src/domain/user.ts`: the three default demo accounts
- `src/domain/parser.ts`: the local parser (Section Cues, vitals, demographics, corrections)
- `src/domain/memory.ts`: Learned Cues, Locked Terms and the Locked Term guard
- `src/server/ai.ts`: the two Gemini calls, Leftover and Review (default `gemini-3.5-flash-lite`; retries, then falls back to `gemini-4-hydrogen` when busy or slow)
- `src/app/api/dictate/route.ts`, `src/app/api/review/route.ts`: the API routes
- `src/lib/store.ts`: browser storage, the mock session and seed data
- `src/components/AuthGate.tsx`: demo route guard and `/login`
- `src/components/Workspace.tsx`: the Consultation workspace
