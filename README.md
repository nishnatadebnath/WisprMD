# WisprMD

Voice-first case-taking for clinicians, built for the Wispr Flow hackathon.
Speak naturally (with [Wispr Flow](https://wisprflow.ai)) and get a structured **SOAP Note** that you can correct and sign off by voice.

> Hackathon demo · synthetic data only · **not for clinical use**.

## What it does

- **Dictate, then generate.** Talk through the Consultation in any mix of languages (e.g. Hindi/English). End with “generate note” or press ⌘/Ctrl + Enter. The raw Dictation and the structured SOAP Note sit side by side.
- **Voice Corrections.** Keep talking (“actually the onset was two hours ago”) and only the affected fields change, highlighted.
- **Gaps.** A baseline checklist plus complaint-specific follow-up questions. They close as you dictate; say “skip allergies” to dismiss one.
- **Red Flags.** Dangerous combinations of findings. Each must be addressed in the plan or dismissed (“dismiss chest pain flag”) before Sign-off.
- **Sign-off.** Say “sign the note”, then “confirm”. The SOAP Note is stamped and locked.
- **Copy as text** and **Print / PDF**.

One Claude call per Dictation returns the updated note, Gaps and Red Flags together. Voice commands are matched locally at no cost. The AI never writes the Assessment or Plan itself (see `docs/adr/0002-...`).

Wispr Flow is the only voice input: the app has no microphone of its own (see `docs/adr/0001-...`). Without Flow, type or use **Load sample**.

## Run it

```bash
npm install
cp .env.example .env.local   # then add your ANTHROPIC_API_KEY
npm run dev
```

Open http://localhost:3000. Data is kept in your browser (localStorage); **Reset demo data** restores the synthetic patients.

Deploying to Vercel: import the repo and set `ANTHROPIC_API_KEY` as an environment variable.

## Project map

- `GLOSSARY.md`: the domain language (Clinician, Case, Consultation, SOAP Note, Gap, Red Flag, Sign-off…)
- `docs/adr/`: architectural decisions
- `src/domain/`: SOAP Note shape, Consultation rules (Gaps, Red Flags, Sign-off), voice commands, samples
- `src/server/structureDictation.ts`: the single Claude call
- `src/app/api/dictate/route.ts`: the API route
- `src/lib/store.ts`: browser storage and seed data
- `src/components/Workspace.tsx`: the Consultation workspace
