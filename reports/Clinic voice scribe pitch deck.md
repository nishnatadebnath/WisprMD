# WisprMD — Speak the visit, sign the note

**Pitch deck, 30 November 2026.** Voice-first case-taking for clinicians, built on Wispr Flow. India first, with private-clinic doctors.

---

## Slide 1 — WisprMD in one page

**Headline: A doctor speaks the visit in English, Hindi or Hinglish. WisprMD turns it into a structured SOAP note. The doctor corrects it by voice and signs it by voice. The AI never writes the diagnosis or the plan.**

- **Problem:** Doctors spend about 2 hours on desk and EHR work for every hour with patients [1]. In Indian OPDs, consultations can last about 2 minutes [7], so the record is often thin, handwritten or missing [11][12].
- **Solution:** A local keyword parser files most of the dictation with no AI call. The Gemini model only sees the Leftover, the text the parser cannot place. The app learns each doctor's phrasing, so the number of AI calls falls over time. Patients can tell their own story on a locked Patient Screen, and the prescription goes out on WhatsApp.
- **Who it is for:** High-volume private general practitioners and family physicians in India. About 2.3 lakh doctors are reachable (SAM), within about 11 lakh practising allopathic doctors [9][10]. Figures marked [A] are assumptions.
- **What it depends on:** Wispr Flow for voice input, Google Gemini for the AI and Vercel for hosting. WhatsApp links are free. Each piece has a named fallback, and the AI costs about $1.77 per doctor per month at typical use [51].
- **Launch plan and growth:** Paid pilots with 5–10 design-partner doctors. Then a free solo tier plus Pro at ₹999 a month. Then clinic plans and an API. The year-3 target is 2,300–4,700 paying doctors, or ₹2.8–5.6 crore ARR [A].
- **Status, stated plainly:** WisprMD is a hackathon demo. It uses synthetic data, mock sign-in and browser storage. **It is not for clinical use yet.** You can try it at the public guided tour, /demo.

---

## Slide 2 — The problem: documentation takes more time than patients do

**Headline: Paperwork outweighs patient care two to one, and burnout follows.**

- **Global benchmark (2016, still the most-cited figure):** physicians spent nearly 2 hours on EHR and desk work for every 1 hour of face time. That was 49.2% of the office day, against 27.0% with patients. They also logged 1–2 hours of after-hours work each night [1][2].
- **United States, 2025:** 41.9% of about 19,000 physicians reported at least one burnout symptom. Family medicine was at 45% [3].
- **India:** in a pan-India survey of 763 practitioners, 47% reported personal burnout [4]. Separately, 73.9% of medical students and residents in a FAIMA survey reported excessive clerical work [5].
- **Who has this problem:** any doctor who sees patients back to back and must leave a record. The burden is heaviest for outpatient general practitioners, who handle 74% of India's outpatient consultations [32].

---

## Slide 3 — The problem in India: no time to write at all

**Headline: In India the bottleneck is not time lost in the EHR. Doctors see too many patients to write anything down properly.**

- **Very short visits:** about half the world's population gets 5 minutes or less with a primary-care doctor [6]. Three super-specialty OPDs at a Patna government hospital each saw more than 200 patients a day, at about 2.2 minutes per consultation [7].
- **Thin workforce:** India reports 1 doctor per 811 people, but only by counting AYUSH practitioners and assuming 80% of registered doctors are active [8].
- **Poor records:** prescription audits found 23.9% illegible and 29.9% incomplete at one hospital [11], and 11% illegible plus 20% barely legible at another [12].
- **Rules are tightening:**
  - The NMC requires generic-name prescriptions that are legible and "as far as possible" typed [14].
  - In 2025, following a High Court order, the NMC told medical colleges that a legible prescription is part of the right to health [13].
- **Language gap:** only about 10.6% of Indians speak any English [18]. Doctors write notes in English, but they consult in Hindi, regional languages and a constant mix of the two.
- **The record infrastructure exists, but the content does not:** India has about 94 crore ABHA health IDs and more than 105 crore linked records (July 2026) [15]. What is missing is good clinical notes captured at the point of care. (Inference: no figure exists for how many linked records are OPD notes.)

---

## Slide 4 — The problem with today's AI scribes: costly, ambient, and error-prone

**Headline: Existing scribes record the whole room and write the whole note. That costs too much for Indian clinics and leaves doctors more to check.**

- **Price:** global scribes cost about $39–750 per clinician per month [21]:
  - Freed: $39–119 [22].
  - Heidi: a free tier, then about $99 and up [23].
  - DAX and Abridge: enterprise contracts, quote-only [21].
- **Ambient speech recognition struggles in Indian OPDs:**
  - In a 2025 benchmark, speech recognition systems that did well on Indian English failed on code-mixed or vernacular doctor–patient speech [19].
  - Fast turn-taking and overlapping voices make ambient extraction hard [20].
- **Errors in AI-written notes:**
  - At UC Davis, reviewers found omissions in 18% of AI notes and hallucinations in 11.5%. They rated 5.3% as posing serious or imminent risk [29].
  - Another study found that 70% of draft notes had at least one error [30].
- **Time savings are modest even in long US visits:**
  - Time in notes fell 9.5% with Nabla, and DAX showed no significant change (UCLA randomized trial) [26].
  - Another trial saved 0.36 hours a day [27].
  - Inference: in a 2–5 minute visit, reviewing a full AI-written note can cancel out the time saved.

---

## Slide 5 — The solution: speak, structure, sign

**Headline: WisprMD turns natural dictation into a structured SOAP note that the doctor corrects and signs by voice, in English, Hindi or Hinglish.**

1. **Speak.** The doctor dictates through Wispr Flow, which supports Hindi and has a dedicated Hinglish model [48][49]. WisprMD has no microphone of its own. Without Flow, the doctor can type or load a sample.
2. **Structure.**
   - Dictation that starts with a section cue ("chief complaint…", "HPI…", "allergies…", "plan…") goes into that field word for word, with no AI call.
   - Vitals ("BP 150 over 95, pulse 104") and patient details ("Rajesh Menon, 52 year old male") are parsed on the device.
   - Only the Leftover goes to Google Gemini.
3. **Correct.** Voice Corrections such as "change allergies to sulfa drugs" are handled locally. Only corrections the parser cannot handle go to the AI.
4. **Review.**
   - Saying "sign the note" runs one AI Review for Red Flags and Gaps.
   - The doctor must address each Red Flag in the plan or dismiss it.
5. **Sign.** Saying "confirm", "haan" or "theek hai" signs and locks the note. Voice commands are plain keyword lists with no AI call.
6. **Share.** After sign-off, the Diagnosis and Plan go to the patient exactly as written, as typed text in a WhatsApp message. The doctor can also copy the note as text or print it to PDF.

---

## Slide 6 — Solution: parser first, AI only when needed, and fewer AI calls over time

**Headline: WisprMD uses the AI as little as possible, and the AI it does use costs less as the app learns how each doctor talks.**

- **Most structure comes from the parser.** Cued sections, vitals, patient details, simple corrections and every voice command are handled on the device.
- **Learned Cues:**
  - Each AI call reports the lead-in phrases the doctor used, such as "patient complains of".
  - Those phrases become Learned Cues, so the parser handles them next time with no AI call.
- **Locked Terms:** clinical words become Locked Terms, which the AI may never reword.
- **The doctor stays in control.**
  - Learned Cues and Locked Terms are listed on a Memory page, where the doctor can remove them.
  - The app never changes them on its own.
- **Measured on every visit:**
  - Each Consultation shows how many AI calls it made.
  - Every field is labelled with where it came from: your words, AI or typed.
- **Why it matters:**
  - Lower cost: one Gemini call costs about $0.0017 [51].
  - Fewer places for the AI to make things up [29][30].
  - Less to review in a short visit.
  - Inference to confirm in pilots: we have not yet measured how quickly AI calls fall.

---

## Slide 7 — Solution: safety by design, and a patient who tells their own story

**Headline: The doctor writes the clinical judgment, the patient supplies the history, and every word has a visible source.**

- **The AI never writes the Assessment or Plan.**
  - Competing scribes generate the whole note for the doctor to review. The NHA scribe, for example, covers diagnosis and plan [16].
  - In WisprMD the AI only sorts the Leftover, applies corrections and runs the sign-off Review.
- **Review before Sign-off** targets omissions, the most common error type in AI notes [29]. The doctor cannot sign until each Red Flag is addressed or dismissed.
- **Patient Narration:**
  - On a locked Patient Screen, the patient tells their story in English or Hindi and answers up to 3 follow-up questions.
  - The Subjective section is drafted from this and marked "From patient" until the doctor confirms it. The doctor enters a PIN to return.
  - Possible Problems are shown only to the doctor.
  - Inference: this moves history-taking into waiting time, which averaged about 98 minutes in one Kolkata study. That figure is not fully sourced; see the Appendix.
- **WhatsApp prescription:**
  - The app writes a typed message, opens WhatsApp click-to-chat, and the doctor presses Send. WisprMD sends nothing itself.
  - 10-digit numbers are treated as Indian (+91).
  - Reach: WhatsApp has about 54–56 crore users in India [44].
  - This matches the NMC's preference for typed prescriptions [14].
- **Roles:**
  - Admin manages the team and sees analytics, but not clinical notes.
  - Doctors see only their own notes.
  - Staff only register patients.

---

## Slide 8 — Who it is for: the users

**Headline: The first user is the high-volume private general practitioner. Clinic staff, specialists, residents and patients follow.**

| User | Role in WisprMD | Why they adopt | Evidence |
|---|---|---|---|
| **Private GP or family physician (beachhead)** | Doctor: dictates, corrects, signs | GPs carry 74% of India's outpatient consultations | [32] |
| Specialists: paediatrics, gynaecology, dermatology, orthopaedics | Doctor | The next-largest consultation categories | [32] |
| Clinic receptionist or assistant | Staff: registers patients | One per small clinic [A]; no national count exists | — |
| Clinic owner or chain manager | Admin: team and analytics, no clinical notes | Oversight without seeing patient data | — |
| Residents and medical students | Free tier; future paying doctors | About 1.29 lakh MBBS seats a year (2025–26) | [33] |
| Patients | Narrate on the Patient Screen; receive the WhatsApp prescription | Only about 10.6% speak English; Hindi intake reaches more | [18][44] |

- **Readiness signals:**
  - Indian clinicians using AI at work rose from 12% (2024) to 41% (2025), and 48% in the 2026 edition. The sample was small (n≈292), so treat this as directional [34].
  - 6.79 lakh professionals were on ABDM's Healthcare Professionals Registry by August 2025 [42].
  - EMR adoption in India is rising, helped by ABDM and a new EMR certification program [75].
- **Where care happens:** private providers handled about 70% of outpatient care (NSS 75th round, 2017–18) [31].

---

## Slide 9 — Market size: how many users there could be

**Headline: About 2.3 lakh private small-clinic doctors in India can be reached (a ₹279 crore yearly SAM), inside a global AI scribe market worth $1.4–2.2B.**

**India, bottom-up (price ₹1,000 per doctor per month = ₹12,000 a year [A1]):**

| Layer | How it is built | Doctors | Value per year |
|---|---|---|---|
| **TAM** | 13.86 lakh allopathic + 7.52 lakh AYUSH × 80% active [9][10] | ~17.1 lakh | **₹2,052 cr (~$233M)** |
| **SAM** | Allopathic active (11.09 lakh) × 70% private [31] × 50% small clinic [A4] × 60% digitally ready [A5] | **~2.33 lakh** | **₹279 cr (~$32M)** |
| **SOM, year 3** | 1–2% of SAM [A6] | **2,329–4,657** | **₹2.8–5.6 cr ARR (~$0.3–0.6M)** |

- **Sensitivity:** at ₹1,500 a month, SAM is ₹419 crore. If 70% of private doctors work in small clinics instead of 50%, SAM is about 3.26 lakh doctors and ₹391 crore.
- **Patient-side volume:**
  - India has about 4 billion doctor consultations a year (FY21) [43].
  - Inference: at a 70% private share, about 2.8 billion private consultations a year could each produce a note and a prescription.
- **Global category:**
  - Analysts put AI medical scribe software at $1.39B [38] to $2.2B [39] in 2025, growing about 20–27% a year to about $5–6B by 2030 [37][39][40].
  - These estimates disagree by about 1.6x on the 2025 base.
- **Global users:**
  - About 12.65 million doctors worldwide (2020) [46], including 1.08 million US physicians (2024) [45].
  - 29% of US physicians already use voice or ambient scribes [35].
  - Where health systems offer scribes, typically 20–50% of clinicians adopt them [36].
  - Illustrative global TAM: about $3.8B a year (US at $79 a month, rest of world at $20 a month [A]).
- **Caveat:** no analyst publishes an India AI-scribe market figure, and no national count of private clinics exists. A4 and A5 are our assumptions.

---

## Slide 10 — Competition: EkaCare and the NHA, addressed directly

**Headline: The government has endorsed voice scribing by choosing EkaCare. WisprMD competes for the private clinic doctor who wants control, not the public facility.**

- **The threat:**
  - On 11–13 November 2026, the NHA chose EkaCare to build an ambient AI voice scribe for public facilities [16][17]:
    - It covers 15+ Indian languages, with FHIR notes linked to ABHA.
    - Doctors log in through HPR, and a doctor must approve each note.
  - EkaCare runs its own speech model and LLM, Parrotlet.
  - EkaScribe costs about $20–25 a month [25].
  - Eka had about 65,000 doctors onboarded and about 12,000 paying in November 2025 [25], and says EkaScribe has 1,000+ private-practice users [17]. These are company claims.
- **Where WisprMD differs:**

| | WisprMD | EkaScribe / NHA scribe | Freed / Heidi | DAX / Abridge |
|---|---|---|---|---|
| How speech is captured | One speaker: the doctor dictates | Ambient, whole room | Ambient | Ambient |
| Who writes the Assessment and Plan | **Doctor only** | AI drafts, doctor approves [16] | AI drafts | AI drafts |
| AI use per note | Parser first; AI only for the Leftover, and falling | Full generation | Full generation | Full generation |
| Patient self-narration screen | **Yes (English/Hindi)** | Not found | Not found | Not found |
| Prescription to patient | Typed, over WhatsApp | ABHA link (public) | No | No |
| Price | Proposed ₹999/month + Flow | ~$20–25/month [25] | $39–119 [22] | Enterprise [21] |
| Indian languages | Through Flow (Hindi, Hinglish) [48][49] | 15+ [16] | Many, English note out [23] | 28 in, English note out [24] |

- **Honest gap:** EkaCare leads on language breadth, public-sector distribution and its own speech stack. WisprMD should not compete on language count.
- **Our position:**
  1. Doctor-authored clinical judgment.
  2. The lowest AI cost per note.
  3. Patient intake during waiting time.
  4. A private option: in one small survey, 74% of doctors were uncomfortable with government controlling their data [70].
- **Coexist, don't fight:** export FHIR notes and link them to ABHA using the MedScribe Alliance schema [17], so WisprMD fits alongside the national rails rather than against them.

---

## Slide 11 — What it depends on: voice tools, AI models and services

**Headline: WisprMD runs on four outside services. Wispr Flow is the biggest cost to the doctor; the AI is cheap per doctor.**

| Dependency | What it does | Current price | Cost per doctor per month (40 patients/day, 26 days) |
|---|---|---|---|
| **Wispr Flow** (only voice input) | Dictation into any text box; Hindi and Hinglish | Free tier 2,000 words/week; Pro $15 ($12 billed annually); Growth $23 with a HIPAA BAA [47] | **$12–15**, paid by the doctor (the free tier is too small for clinical use [A]) |
| **Google Gemini** `gemini-3.5-flash-lite` (default) | Sorts the Leftover, handles complex corrections, runs the sign-off Review | $0.30 input / $2.50 output per 1M tokens [51] | **About $1.77** at 1 call per visit; **$5.30** at 3 calls (worst case) |
| **Gemini** `gemini-4-hydrogen` (fallback) | Used after the main model fails twice (503, 429 or timeout; 20 s per attempt) | $1.50 / $7.50 per 1M tokens [51] | $18.72 if every call fell back (worst case) |
| **Vercel** (or Docker) | Hosts the Next.js app | Hobby free; Pro $20 per team member [60] | Small, shared across all doctors |
| **WhatsApp click-to-chat** | Prescription to the patient | Free; the doctor's own WhatsApp sends it | **₹0** |

- **Cost arithmetic:**
  - One Gemini call is about 1,500 tokens in and 500 out, or about $0.0017 (≈₹0.15).
  - A visit with 0–3 calls costs $0–0.005 [51].
- **Gross margin (inference):**
  - At ₹999 (≈$11.35), typical AI cost leaves about 84% before hosting and support. The worst case leaves about 53%.
  - The margin improves as Learned Cues push AI use toward 1 call per visit, the Review alone.
- **Total cost to the doctor (stated honestly):**
  - WisprMD at ₹999 plus Flow Pro at about $15 (≈₹1,320, US list price) comes to about ₹2,300 a month.
  - EkaScribe costs about ₹1,760–2,200 [25].
  - Flow has regional pricing in 24 currencies, but we found no Indian price [47].
  - Negotiating regional or bundled Flow pricing is a priority.
- **Wispr Flow's staying power:**
  - $280M Series B at a $2B valuation (August 2026), about $361M raised in total [50].
  - Runs on Mac, Windows, iOS and Android [47].
  - There is no public API or SDK [47][48], so WisprMD uses Flow only as a keyboard layer.

---

## Slide 12 — If it gets costly or stops working: the fallback plan

**Headline: Every outside dependency can be swapped out, and the core note can still be written with no AI at all.**

| If this happens | Effect on WisprMD | Fallback | Cost of the fallback |
|---|---|---|---|
| **Gemini main model overloaded or rate-limited** | One call is delayed | Already built: retry twice, then `gemini-4-hydrogen` | About 3.5x per call; still ≤$18.72/month worst case [51] |
| **Gemini is down entirely** | Leftover sorting, complex corrections and the AI Review stop. Today Sign-off waits for the Review, so the note stays a saved draft and the app shows "Review failed" | Cued dictation, vitals, patient details, simple corrections and voice commands keep working on the device, and the draft is kept. Planned: let the doctor sign without the AI Review, with that recorded on the note | $0 |
| **Gemini prices rise** (Flash prices double on 1 Jan 2027; each Flash-Lite generation has cost more) [51] | AI cost per doctor goes up | Model IDs are configurable. Options: `gemini-2.5-flash-lite` at about $0.00035 per call (about $1.09/month worst case) [51]; Claude Haiku 5.5 at $0.10/$0.50 [58]; GPT-5 mini at $0.25/$2.00 [59] | Equal or lower; prompts must be re-tested |
| **A Gemini model is retired** (past models lasted about 12–16 months; there is no fixed notice period) [52] | The configured model ID stops working | Switch the model ID; the code already supports a default and a fallback | Engineering time |
| **Wispr Flow raises prices or changes tiers** | Doctors pay more | Flow simply types into the text box. OS dictation or another dictation app needs no code change. Hindi support in OS dictation is **not yet verified** | $0 |
| **Wispr Flow stops working or goes offline** (it needs internet [48]) | No voice input | Short term: typing. Long term: add WisprMD's own microphone with Sarvam Saaras V4 (22 Indian languages, about ₹30/hour) [54][55], self-hosted AI4Bharat IndicConformer (open source) [56], or general cloud speech recognition at about $0.0025–0.008/min [57] | Sarvam: about ₹1,040–2,600 per doctor per month at 2–5 min of dictation per patient [A] |
| **Vercel becomes costly** | Hosting bill rises | The app already runs in Docker on any cloud, including India-region hosts | Similar |
| **Automated WhatsApp sending needed** | Not needed today | WhatsApp Business Platform utility messages at about ₹0.115 each [61] | About ₹120 per doctor per month plus GST and provider fees |

- **Lesson:** the expensive dependency, Flow, is the easiest to replace. The fragile one, the Gemini model life cycle, is already handled in code. Inference: no single vendor can shut WisprMD down.

---

## Slide 13 — What it depends on: data rules and compliance

**Headline: Real patient data needs paid AI keys, Indian data-protection compliance and careful clinical framing. None of this is in place yet.**

- **Gemini's free tier must not see patient data.** Google uses free-tier content to improve its products; paid-tier content is not used [51]. US patient data must go through Google Cloud's Agent Platform (formerly Vertex AI) under Google's BAA [53].
- **Wispr Flow's HIPAA BAA** is only on the Growth ($23) and Enterprise tiers [47]. The company has confirmed that the app can read keystrokes [48]. No Indian data-residency statement was found.
- **India's DPDP Rules 2025** were notified on 13 November 2025. Most notice, consent, security and breach duties apply from about **13 May 2027** [62]. In a hosted version, the clinic is the data fiduciary and WisprMD is its processor. Sending dictation to a foreign AI provider needs notice and consent.
- **CDSCO software guidance:**
  - Software that makes treatment recommendations can count as a medical device [63].
  - Because the AI never writes the Assessment or Plan, WisprMD is positioned as a documentation tool.
  - The Red Flags Review is the closest feature to clinical decision support and will be framed and reviewed with counsel.
- **Today:** the demo keeps everything in browser localStorage on the device, uses synthetic patients and has mock sign-in. **It must not take real patient data until these controls exist.**

---

## Slide 14 — Launch plan: how it reaches its first users

**Headline: Make it safe for real data, prove the time saved with 5–10 heavy-volume private GPs, then open a free tier.**

**Phase 0 — Production readiness (months 0–2)**
- The public Demo Tour at /demo is live, with Patient and Doctor Journeys and a "Say it for me" button that works without Flow. It is the main call to action.
- Build list: real sign-in, server storage in an Indian region, paid Gemini keys, a bilingual patient consent screen, a DPDP processor agreement, and retention limits.

**Phase 1 — Design-partner pilot (months 2–4)**
- **Who:** 5–10 private GPs who see 40+ patients a day.
  - In the Kaiser deployment, the top third of users drove 89% of use [28], so heavy users show results fastest.
- **Format:** 4–8 weeks, starting with a one-week baseline of manual note time.
- **What we measure:**
  - Minutes per note, the share of notes signed the same day, and after-hours documentation.
  - Corrections per note and AI calls per visit, which give us cost.
  - Weekly active use, doctor NPS and a 30-day burnout check.
- **Realistic benchmarks:**
  - Measured savings elsewhere were 16 minutes a day (MGB/UCSF) [68].
  - One multicenter study saw burnout fall from 51.9% to 38.8% [69].
  - **We will not claim any time saved until our own pilot data exists.**

**Phase 2 — Public launch (months 4–9)**
- A free solo tier capped at a set number of signed notes a month, plus Pro.
- Channel tests (hypotheses, not yet proven):
  - Short videos of a doctor dictating in Hinglish and getting a signed SOAP note.
  - Resident and medical-college WhatsApp groups.
  - CME talks at local IMA branches.
  - Doctor-to-doctor referral, the route Practo Ray used with small clinics [64].
- **Credibility steps:** register in the ABDM sandbox, add HPR doctor login and ABHA linking, and export FHIR notes in the MedScribe Alliance format [17].
- Only mention DHIS incentives if the scheme is still running. It was confirmed only through June 2025 [77].

---

## Slide 15 — Growth: pricing, conversion and expansion

**Headline: Grow the way Heidi did, with a generous free tier and paid upgrades, priced below EkaScribe. Expand to clinics, then APIs, then other markets.**

- **Pricing (hypothesis, built from the evidence):**

| Plan | Price | For |
|---|---|---|
| Student / Resident | Free | Future paying doctors [33] |
| Solo Free | ₹0, capped number of signed notes | Trial; overcomes reluctance to pay |
| **Pro** | **₹999–1,499/month**, annual plan with about 2 months free | High-volume GPs. Anchors: Practo Ray ₹999–1,999 [41], EkaScribe about $20–25 [25], NAIQ ₹1,999+ [74] |
| Clinic | Per seat, with a DPDP processor agreement and ABDM export | Multi-doctor clinics; adds Admin and Staff roles |
| API | Per consultation | Telemedicine platforms and hospital chains |

- The annual plan fits doctors' stated preference: 34% of Indian doctors willing to pay preferred annual subscriptions [70].
- **Conversion math [A]:**
  - Eka converted about 18% of free doctors to paid [25].
  - At that rate, reaching 2,329–4,657 paying doctors needs about **13,000–26,000 free sign-ups by year 3**.
- **Benchmarks that self-serve growth works:**
  - Freed grew from about $1M ARR (October 2023) to $13M (October 2024) and about $33M (August 2026) [65].
  - Heidi reached about $50M ARR in 24 months [65]. Its free plan offers unlimited transcription [66], and 79% of its Canadian clinicians use the free version [67].
  - These are analyst and press estimates.
- **Warning from the same data:** Freed's growth slowed to +22% year to date in 2026 as free, bundled scribes spread [65]. In India, Eka's free tiers and the NHA scribe play that role, which is why differentiation (Slide 10) matters more than price.
- **Expansion order:**
  1. Indian hospital chains and telemedicine through an API. Augnito reached 8,000+ doctors in 150+ hospitals this way (company claim) [76].
  2. More Indian languages.
  3. Middle East, UK, Australia and Southeast Asia. Heidi targets less-competitive markets outside the US [65].
  4. The US last, where Freed, Abridge and DAX are entrenched [65].
- **Optional later revenue:** pharma budgets already pay to reach Indian doctors [73]. We are deliberately setting this aside because of conflict-of-interest risk.

---

## Slide 16 — Status, risks and what we need

**Headline: The product works end to end in a demo. The next step is evidence from real clinics.**

- **What exists today (built for the Wispr Flow hackathon):**
  - Dictation into a structured SOAP note, with the parser first and AI only for the Leftover.
  - Learned Cues, Locked Terms and a Memory page.
  - Voice Corrections, and Review before Sign-off with Red Flags.
  - Provenance on every field and an AI-call count per Consultation.
  - Patient Narration in English and Hindi.
  - WhatsApp prescription sharing and Print/PDF.
  - Admin, Doctor and Staff roles.
  - The public Demo Tour.
- **What it is not, yet:**
  - It uses synthetic data, mock sign-in and browser storage.
  - It has no measured time savings, no clinical validation and no paying users.
- **Top risks and responses:**
  1. **EkaCare and the NHA take the category.** Response: focus on private clinics, doctor-authored judgment and ABHA interoperability (Slide 10).
  2. **The combined price with Flow is too high.** Response: negotiate regional or bundled pricing with Wispr; support OS dictation; free tier.
  3. **AI errors.** Response: the AI never writes the Assessment or Plan, every field shows its source, and the doctor must address Red Flags before signing.
  4. **Compliance.** Response: meet the DPDP controls before taking real data, and keep the documentation-tool framing for CDSCO.
  5. **Private clinics adopt slowly.** Known barriers are cost, staff resistance and EMRs seen as time-consuming [71]. Qure.ai earned under 5% of its revenue in India [72]. Response: free entry, no IT staff needed, and a prescription the patient gets on day one.
- **What we need next:**
  - 5–10 design-partner clinics.
  - A conversation with Wispr about vertical partnership, regional pricing and API access.
  - Cloud and AI credits for an India-region pilot.
  - Clinical and legal advisers for DPDP and CDSCO review.

---

## Appendix A — Assumptions and labels

- **[A] marks our assumption or estimate. "Company claim" marks figures a company published that no independent source has verified.**
- **A0** Exchange rate ₹88 = US$1 (not sourced).
- **A1** Price ₹1,000 per doctor per month for market sizing; ₹999 used for margin.
- **A2** 80% of registered doctors active (the government's own assumption [8]).
- **A3** 70% private share of outpatient care, used as a proxy for doctors in private practice [31].
- **A4** 50% of private doctors work in small or solo clinics (no census exists).
- **A5** 60% digitally ready. Cross-checks: about 40% are on the HPR registry [42]; 41–48% of Indian clinicians use AI [34].
- **A6** Year-3 capture of 1–2% of SAM.
- **A7** Workload: 40 patients a day, 26 working days, 0–3 Gemini calls per visit; 1,500 input and 500 output tokens per call.
- **A8** 2–5 minutes of dictation per patient (used only for the speech-to-text fallback cost).
- **A9** Rest-of-world scribe price of $20 a month (global TAM only).
- **A10** The Wispr Flow free tier is not enough for clinical use. At 40 patients a day, 2,000 words a week is about 50 words per patient per week.
- **Unverified items:**
  - Hindi support in OS dictation.
  - India-specific Wispr Flow pricing.
  - The Kolkata 98-minute wait figure (source URL not pinned down).
  - How fast AI calls fall per doctor.
  - EkaScribe outcome data.
  - Prices for Claude Haiku 5.5 and GPT-5 mini (third-party sources).
  - DHIS status in 2026.
- **Conflicting sources:**
  - Competitor prices come mainly from comparison blogs, often written by competitors.
  - The two Eka figures (12,000 paid doctors; 1,000+ EkaScribe doctors) probably measure different products.

## Appendix B — Sources

1. AMA, "Clicks and keyboards stealing face time with patients" (Sinsky et al., Annals of Internal Medicine, 2016). https://www.ama-assn.org/practice-management/digital/clicks-and-keyboards-stealing-face-time-patients
2. Healio, "Physicians spend nearly 50% of their time on EHR, desk work". https://www.healio.com/primary-care/practice-management/news/online/%7B063320c8-6954-45b8-89dc-3b293772d441%7D/physicians-spend-nearly-50-of-their-time-on-ehr-desk-work
3. AMA press release, physician burnout rates 2025. https://www.ama-assn.org/press-center/ama-press-releases/ama-physician-burnout-rates-are-falling-specialty-gaps-remain
4. UMKC research listing, burnout among healthcare practitioners in India. https://research.umkc.edu/segal/publications/assessment-burnout-among-healthcare-practitioners-india-survey-based-nationwide-study
5. Medical Dialogues, FAIMA clerical workload survey. https://medicaldialogues.in/news/education/nearly-74-percent-medicos-in-india-under-excessive-clerical-workload-survey-158185
6. University of Oxford, Irving et al., BMJ Open 2017. https://www.phc.ox.ac.uk/news/primary-care-consultations-last-less-than-5-minutes-for-half-the-worlds-population
7. IJCMPH, patient-doctor ratio across nine super-specialty clinics (Patna). https://www.ijcmph.com/index.php/ijcmph/article/view/5276
8. Medical Dialogues, doctor–population ratio 1:811 (Dec 2025). https://medicaldialogues.in/news/health/doctors/indias-doctor-population-ratio-1811-govt-tells-parliament-159970
9. Rajya Sabha PQ 267, 4 Feb 2025 (13,86,150 allopathic doctors). https://rsdebate.nic.in/bitstream/123456789/757882/1/PQ_267_04022025_U267_p410_p410.pdf
10. Medical Dialogues, 7,51,768 AYUSH practitioners. https://medicaldialogues.in/ayush/ayurveda/news/doctor-population-ratio-in-india-1811-including-ayush-practitioners-mos-health-informs-parliament-142912
11. PMC3562966, prescription audit, rural Maharashtra. https://pmc.ncbi.nlm.nih.gov/articles/PMC3562966
12. IJRMS, prescription legibility, AIMS Mandya. https://www.msjonline.org/index.php/ijrms/article/view/1978
13. Careers360, NMC directive on legible prescriptions (2025). https://news.careers360.com/nmc-medical-colleges-directive-sub-committee-dtc-monitor-prescription-legible-handwriting-generic-drugs-right-to-health
14. Medical Dialogues, NMC prescription guidelines (RMP Regulations 2023). https://medicaldialogues.in/health-news/nmc/how-to-write-a-prescription-check-out-nmcs-prescription-guidelines-for-doctors-115831
15. PIB, ABDM status document, July 2026. https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jul/doc202676912801.pdf
16. Analytics India Magazine, NHA selects EkaCare for AI voice scribe (Nov 2026). https://analyticsindiamag.com/ai-news/nha-selects-ekacare-for-ai-voice-scribe-in-public-health-facilities
17. Outlook Business (press release wire), EkaCare selected as NHA technology partner (Nov 2026). https://www.outlookbusiness.com/spotlight/pr-wire/ekacare-selected-as-a-technology-partner-for-national-health-authoritys-ambient-ai-enabled-voice-scribe-solution-for-doctors
18. Wikipedia, Multilingualism in India (Census 2011). https://en.wikipedia.org/wiki/Multilingualism_in_India
19. arXiv 2512.10967, "ASR Under the Stethoscope" (Dec 2025). https://arxiv.org/html/2512.10967v1
20. arXiv 2603.06373, DASHA (Mar 2026). https://arxiv.org/abs/2603.06373
21. Commure, AI scribe pricing (a competing vendor's blog). https://www.commure.com/blog-scribe/scribe-pricing
22. Freed, cost of AI scribes. https://getfreed.ai/resources/cost-of-ai-scribes
23. Heidi Health, AI medical scribe cost. https://www.heidihealth.com/blog/ai-medical-scribe-cost
24. Abridge support, recording in multiple languages. https://support.abridge.com/hc/en-us/articles/30235001206419-Record-an-Encounter-in-Multiple-Languages
25. YourStory, Eka Care (Nov 2025). https://yourstory.com/2025/11/healthtech-startup-eka-care-ai-standardise-medical-records-doctor-patient
26. UCLA Health, AI scribe randomized trial (NEJM AI, 2025). https://www.uclahealth.org/news/release/ucla-study-finds-ai-scribes-may-reduce-documentation-time
27. News-Medical, Afshar et al., NEJM AI 2025. https://www.news-medical.net/news/20251126/AI-tools-can-ease-documentation-burden-and-reduce-physician-burnout.aspx
28. AMA, Kaiser Permanente AI scribes save 15,000+ hours. https://ama-assn.org/practice-management/digital-health/ai-scribes-save-15000-hours-and-restore-human-side-medicine
29. eScholarship, UC Davis AI scribe note review (JMIR Med Inform 2026). https://escholarship.org/uc/item/9r89g3sp
30. JMIR 2025, Biro et al. research letter. https://jmir.org/2025/1/e64993/PDF
31. NITI Aayog, private share of outpatient care (NSS). https://www.niti.gov.in/hi/node/604
32. Consultancy.in, India's outpatient and consultation market (Praxis, FY21). https://www.consultancy.in/news/3713/indias-outpatient-healthcare-and-doctor-consultation-market-in-5-charts
33. Medical Dialogues, 1,29,026 MBBS seats 2025–26. https://medicaldialogues.in/news/education/altogether-129026-mbbs-seats-available-for-2025-26-nmc-releases-final-seat-matrix-details-160748
34. Elsevier, Indian clinicians embracing AI. https://www.elsevier.com/en-in/about/press-releases/elsevier-survey-finds-indian-clinicians-embracing-ai-and-trusted-clinical-tools
35. Doximity, State of AI in Medicine 2026. https://www.doximity.com/reports/state-of-ai-medicine-report/2026
36. PHTI, adoption of AI in healthcare delivery (Mar 2025). https://phti.org/wp-content/uploads/sites/3/2025/03/PHTI-Adoption-of-AI-in-Healthcare-Delivery-Systems-Early-Applications-Impacts.pdf
37. GII / The Business Research Co., AI medical scribe software market. https://www.gii.tw/report/tbrc1987581-artificial-intelligence-ai-medical-scribe-software.html
38. Towards Healthcare, AI in medical scribing market. https://www.towardshealthcare.com/insights/ai-in-medical-scribing-market-sizing
39. Market Intelo, AI medical scribe software market. https://marketintelo.com/report/ai-medical-scribe-software-market
40. Technavio, AI medical scribe software market. https://www.technavio.com/report/ai-medical-scribe-software-market-industry-analysis
41. Fitgap, Ray by Practo pricing. https://us.fitgap.com/products/ray-by-practo
42. PIB / New India Samachar, ABDM HFR and HPR counts (Aug 2025). https://newindiasamachar.pib.gov.in/WriteReadData/flipbook/2025/Aug/1st/English/files/basic-html/page31.html
43. Statista, India outpatient consultations by sector. https://www.statista.com/statistics/1264647/india-number-of-outpatient-consultations-by-sector/
44. Statista, WhatsApp users in India. https://www.statista.com/statistics/1146773/whatsapp-users-in-india/
45. Journal of Medical Regulation, FSMB 2024 physician census. https://www.jmronline.org/content/111/2/7
46. PMC table, medical doctors worldwide (WHO-derived, 2020). https://pmc.ncbi.nlm.nih.gov/articles/PMC9237893/table/T1
47. Wispr Flow docs, Flow plans and what's included. https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included
48. Wikipedia, Wispr Flow. https://en.wikipedia.org/wiki/Wispr_Flow
49. remotework.business, Wispr Flow Android launch and Hinglish model (Feb 2026). https://remotework.business/2026/02/23/wispr-flow-launches-android-app-expands-ai-dictation-platform-globally/
50. Fortune, Wispr $2B valuation (Aug 2026). https://fortune.com/2026/08/17/wispr-2-billion-valuation-dictations-only-the-beginning/
51. Google AI Studio, Gemini API pricing (Nov 2026). https://aistudio.google.com/docs/pricing
52. Google AI Studio, Gemini model deprecations. https://aistudio.google.com/docs/deprecations
53. Google Cloud, HIPAA compliance and covered services. https://docs.cloud.google.com/docs/security/compliance/hipaa
54. MarkTechPost, Sarvam Saaras V4 (Sep 2026). https://www.marktechpost.com/2026/09/26/sarvam-ai-releases-saaras-v4-a-speech-to-text-model-for-all-22-indian-languages-and-global-english/
55. Smallest.ai, Sarvam speech-to-text pricing. https://smallest.ai/blog/sarvam-ai-speech-to-text-pricing
56. GitHub, AI4Bharat IndicConformerASR. https://github.com/AI4Bharat/IndicConformerASR
57. Sully.ai, speech-to-text API pricing comparison. https://www.sully.ai/blog/speech-to-text-api-pricing
58. technology.org, Claude Haiku 5.5 pricing (Oct 2026; third-party). https://www.technology.org/2026/10/08/claude-haiku-5-5-anthropic-price-benchmarks/
59. langcopilot, GPT-5 mini pricing (third-party). https://langcopilot.com/claude-haiku-4-5-vs-gpt-5-mini-pricing
60. Vercel, pricing. https://vercel.com/pricing
61. Meta, WhatsApp Business Platform pricing. https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
62. Wikipedia, Digital Personal Data Protection Rules, 2025. https://en.wikipedia.org/wiki/Digital_Personal_Data_Protection_Rules,_2025
63. India Briefing, CDSCO guidance on medical device software. https://www.india-briefing.com/news/cdsco-draft-guidance-medical-software-40691.html
64. Franchise India, Practo growth story (2015). https://www.franchiseindia.com/amp/wellness/Practo-A-tech-start-up-on-a-mission-to-help-mankind-live-healthier.5891
65. Sacra, Freed vs Heidi Health. https://sacra.com/research/freed-vs-heidi-health/
66. Heidi help center, free vs Pro plans. https://intercom.help/heidi-health/en/articles/8885030-free-vs-pro-plans-cost-subscription
67. Canadian Healthcare Network, Heidi in Canada. https://canadianhealthcarenetwork.ca/ai-scribe-colossus-down-under-gains-foothold-canada
68. Mass General Brigham, AI scribes and modest documentation-time reductions. https://www.massgeneralbrigham.org/en/about/newsroom/press-releases/ai-scribes-linked-to-modest-reductions-in-ehr-documentation-time
69. PubMed, JAMA Network Open multicenter AI scribe burnout study (Oct 2025). https://pubmed.ncbi.nlm.nih.gov/41037268/
70. Springer (2023), Indian doctors' digital-health payment preferences and data concerns. https://link.springer.com/article/10.1007/s40622-023-00370-z
71. BMC Health Services Research (2025), EMR adoption barriers, Ujjain. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12087044/
72. Mint via Magzter, Qure.ai government tie-ups. https://www.magzter.com/nb/stories/newspaper/Mint-Hyderabad/QUREAI-EYES-GOVT-HEALTHCARE-TIEUPS-TO-SCALE-UP-IN-INDIA
73. Inc42, Doceree. https://inc42.com/startups/doceree-gives-healthcare-marketing-a-21st-century-digital-makeover
74. NAIQ MedScribe pricing (vendor page). https://naiq-pr.pages.dev/
75. KLAS, India EMR 2025. https://klasresearch.com/report/india-emr-2025-an-initial-look-at-adoption-in-a-rapidly-evolving-market/3650
76. IndiaAI, Augnito. https://indiaai.gov.in/article/augnito-leveraging-voice-ai-to-transform-healthcare
77. Digital Health News, DHIS extension. https://www.digitalhealthnews.com/new-govt-extends-digital-health-incentive-scheme-by-another-year
