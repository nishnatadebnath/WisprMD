# WisprMD

**Speak the consultation. Sign the note.**

Voice-first case-taking for doctors, built on Wispr Flow for the Wispr Flow × Scaler hackathon.

---

## 1. The problem

**Doctors spend more time writing than they spend with patients.**

- Doctors spend about 2 hours on notes and screen work for every hour with patients [1].
- In busy Indian clinics a visit can last only 2–5 minutes, so notes are rushed, handwritten or skipped, and prescriptions can be hard to read.
- Most patients speak Hindi or a mix of Hindi and English, but most tools expect English.
- AI scribes exist, but they cost $39–750 per doctor per month [2], record the whole room, and can make mistakes in the notes, including the diagnosis.

---

## 2. The solution

**WisprMD turns a doctor's voice into a structured, signed SOAP note.**

1. **Speak:** the doctor talks naturally through Wispr Flow, in English, Hindi or Hinglish.
2. **Structure:** the words go into the right sections of the note (complaint, history, vitals, allergies, plan).
3. **Correct by voice:** for example, "change allergies to sulfa drugs".
4. **Review:** saying "sign the note" checks for red flags and gaps before signing.
5. **Sign and share:** "confirm" locks the note, and the prescription goes to the patient on WhatsApp.

**Patient Narration:** while waiting, the patient can tell their story on a locked screen in English or Hindi. The doctor gets a draft history to confirm.

---

## 3. What makes it different

- **Parser first, AI only when needed.** Clearly spoken sections, vitals and patient details are placed on the device with no AI call. Only the leftover words go to the AI.
- **It learns how each doctor talks**, so it needs fewer AI calls over time.
- **The doctor stays in charge.** The AI never writes the diagnosis or the plan, and every field shows where it came from: the doctor's words, AI, or typed.
- **Cheap to run:** about ₹150–450 of AI per doctor per month, even at 40 patients a day.

---

## 4. Who it is for

**Doctors in busy private clinics in India, starting with general practitioners.**

- **Primary users:** solo doctors and small clinics. GPs handle about 74% of outpatient visits in India [3].
- **Also:** clinic staff who register patients, the patients who narrate their history, and medical students.
- **How many:**
  - India has about 13.9 lakh registered allopathic doctors and 7.5 lakh AYUSH doctors [4].
  - About 2.3 lakh are private, small-clinic doctors ready for digital tools. They are our first market.
  - Worldwide there are over 12 million doctors, and the AI scribe market is growing about 20% a year [5].

---

## 5. What it depends on

| Service | What we use it for | Cost |
|---|---|---|
| **Wispr Flow** | All voice input. The app has no microphone of its own | $15 per doctor per month (Pro) |
| **Google Gemini** (Flash-Lite, with a backup model) | Leftover words, complex corrections, the review before signing, follow-up questions for patients | Less than $0.01 per consultation |
| **Vercel or Docker** | Hosting | Free to $20 per month |
| **WhatsApp links** | Sending the prescription to the patient | Free |

---

## 6. If it gets costly or stops working

- **Gemini is busy or slow:** already handled. The app retries, then switches to a backup model.
- **Gemini gets expensive:** the model is one setting. We can switch to another Gemini model, Claude, GPT or an open model, and AI is a small cost anyway.
- **Gemini is down:** dictation, vitals, patient details, simple corrections and voice commands still work on the device. The note is saved as a draft until the review can run.
- **Wispr Flow gets costly:** Flow just types into a text box, so any dictation tool works without changing our code.
- **Wispr Flow stops working:** the doctor can type. Later we can add our own speech-to-text, such as Sarvam AI for Indian languages.
- **Hosting gets costly:** the app runs in Docker on any cloud.

---

## 7. Launch plan

**First users: 5–10 busy GPs, then 100 doctors, then a self-serve launch.**

1. **Make it production-ready:** real sign-in, secure storage and consent for patient data.
2. **Pilot (4–8 weeks):** 5–10 high-volume GPs we can reach through our own networks and local doctor groups. We measure minutes saved per patient, notes finished the same day, and whether doctors keep using it.
3. **First 100:** referrals from pilot doctors, medical colleges and resident WhatsApp groups, and the public demo at `/demo`.
4. **Growth loop:** every prescription sent on WhatsApp shows the patient, and the next doctor, what WisprMD does.

---

## 8. How we grow

- **Pricing:**
  - free for students and for light use
  - Pro at about ₹999 per doctor per month
  - clinic plans with roles for admins, doctors and staff
- **Credibility:** connect to India's national digital health system (ABDM), so notes can link to a patient's health ID (ABHA).
- **Expand:** more Indian languages, then hospital chains and telemedicine apps, then other markets with similar clinics.

---

## 9. Where we are

- **Working demo** with a guided tour of the patient and doctor journeys at `/demo`. It also works without Wispr Flow, using "Say it for me".
- **Built today:** voice-to-SOAP notes, learned phrasing, voice corrections, the review before signing, Patient Narration, WhatsApp prescriptions, and roles for admin, doctor and staff.
- **Honest status:** this is a hackathon demo. It uses synthetic patients and a mock sign-in, stores data only in the browser, and is not yet for clinical use.

---

### Sources

1. Sinsky et al., *Annals of Internal Medicine*, 2016: physician time allocation study.
2. Public pricing and reviews of AI scribes (Freed, Heidi, Nabla, Microsoft Dragon Copilot), 2025–2026.
3. Praxis Global Alliance, India outpatient care report, FY21.
4. National Medical Commission / Ministry of Health figures given in Parliament, 2025.
5. WHO health workforce data; AI medical scribe market estimates (Technavio and others), 2025.
