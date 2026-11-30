# Clinical Documentation Burden (India / OPD focus) and the AI Scribe Competitive Landscape

Research date: 30 Nov 2026. Older figures are marked with their year. Many competitor figures come from vendor or affiliate comparison blogs; these are flagged.

## Q1. How much time do doctors spend on documentation vs patient care, and how is it linked to burnout?

### Takeaway
The anchor global stat is still Sinsky et al. (Annals of Internal Medicine, 2016): about 2 hours of EHR and desk work for every 1 hour of direct patient time, plus 1–2 hours each night. US burnout is falling but still affects about 42% of physicians (AMA, 2025). In India, burnout and clerical-load surveys show a similar or worse picture, but there is no rigorous Indian EHR time-motion study.

### Cited Findings
**Global (mostly US)**
- Sinsky et al., *Annals of Internal Medicine*, 5 Sep 2016 (time-motion study of 57 physicians observed for 430 hours across 4 US states, in family medicine, internal medicine, cardiology and orthopedics). For every hour of direct clinical face time, physicians spent nearly 2 more hours on EHR and desk work during the clinic day. — [AMA](https://www.ama-assn.org/practice-management/digital/clicks-and-keyboards-stealing-face-time-patients); [Fierce Healthcare](https://www.fiercehealthcare.com/it/study-for-each-1-hour-patient-time-2-hours-desk-work-for-docs)
- Same study: 49.2% of the office day went to EHR and desk work vs 27.0% to direct face time with patients. Physicians who kept diaries reported 1–2 hours of after-hours work each night, mostly in the EHR. The AMA funded the study. — [Healio](https://www.healio.com/primary-care/practice-management/news/online/%7B063320c8-6954-45b8-89dc-3b293772d441%7D/physicians-spend-nearly-50-of-their-time-on-ehr-desk-work); [NEJM Journal Watch](https://clinician.nejm.org/half-physician-time-spent-ehrs-paperwork-nejm-jw.FW111995)
- AMA Organizational Biopsy 2025 (about 19,000 physicians, 106 health systems): 41.9% reported at least one burnout symptom, down from 43.2% (2024) and 48.2% (2023). The highest rate was in emergency medicine (49.8%) and family medicine was at 45%. Mid-career physicians (6–10 years out of training) were at 48.8%. — [AMA press release](https://www.ama-assn.org/press-center/ama-press-releases/ama-physician-burnout-rates-are-falling-specialty-gaps-remain); [Fierce Healthcare](https://www.fiercehealthcare.com/providers/physician-burnout-falls-third-year-2025-419-american-medical-association)
- The AMA's 2025 report did not measure specific drivers. The AMA notes that past research links EHR documentation and administrative burden to burnout. — [Healthcare Dive](https://www.healthcaredive.com/news/physician-burnout-improving-specialties-lag-ama/817927/)

**India**
- Pan-India survey of 763 healthcare practitioners (fielded Oct 2022, published 2025): personal burnout 47%, work-related burnout 31%, patient-related burnout 35%; 24.9% had all three. Longer daily patient-care hours and night duty were associated with higher burnout. — [UMKC / Manipal research listing](https://research.umkc.edu/segal/publications/assessment-burnout-among-healthcare-practitioners-india-survey-based-nationwide-study)
- FAIMA RMS 2.0 survey (1,260 resident doctors, 28 states and UTs): 87.5% reported burnout symptoms; 61.8% had worked more than 36 hours continuously; 66.1% rated their workload high or extremely high. — [Careers360](https://news.careers360.com/faima-rms-2-0-survey-flags-burnout-among-resident-doctors-61-percent-worked-over-36-hours-sleep-deprivation-staff-shortages)
- FAIMA survey of medical students and residents: 73.9% reported excessive clerical workload (exact date not confirmed). — [Medical Dialogues](https://medicaldialogues.in/news/education/nearly-74-percent-medicos-in-india-under-excessive-clerical-workload-survey-158185)
- Knya Vitals 2025 (more than 10,000 respondents; a private brand's survey, so sampling is weaker): 50% worked more than 60 hours a week, 15% more than 80 hours, and 36% felt weighed down by administrative tasks. — [MedBound Times](https://www.medboundtimes.com/medicine/india-doctors-mental-fatigue-survey-2025)

### Inferences
- The 2016 Sinsky ratio (2:1) is old but still the most-cited figure. Present it as "2016, still the benchmark."
- In India the burden looks different from the US. Indian OPDs often have no EHR at all, so the problem is not time lost in the EHR. It is that there is no time to document, so records are thin, handwritten or missing (see Q2). The pitch should frame it as "too many patients for any documentation," not only "too much documentation."

### Gaps
- I found no peer-reviewed Indian time-motion study that measures documentation time vs face time for OPD doctors.
- The Sinsky abstract figure of 2 hours per hour of face time was confirmed through secondary coverage. I did not open the full paper.

## Q2. India: OPD consultation length, patient load, doctor-to-population ratio, record quality

### Takeaway
Indian OPD consultations are among the world's shortest: about 2 minutes in busy government super-specialty clinics, where some clinics see more than 200 patients a day. Half the world's population gets 5 minutes or less with a primary care doctor. India reports a ratio of 1 doctor per 811 people, but that figure counts AYUSH practitioners and assumes 80% of registered doctors are available. Handwritten prescriptions are illegible in roughly 2–24% of cases depending on the audit, and only a minority of outpatient care happens in settings with structured records.

### Cited Findings
**Consultation length and load**
- Irving et al., *BMJ Open* 2017 (systematic review: 67 countries, 179 studies, 28.5 million consultations): mean primary care consultation length ranged from 48 seconds (Bangladesh) to 22.5 minutes (Sweden). In 18 countries holding about half the world's population, the average was 5 minutes or less. — [Oxford Primary Care](https://www.phc.ox.ac.uk/news/primary-care-consultations-last-less-than-5-minutes-for-half-the-worlds-population); [Southampton repository](https://eprints.soton.ac.uk/433421/)
- Patna government hospital, nine super-specialty OPDs (2018 data): gastroenterology, neurology and oncology each saw more than 200 patients per working day, with consultations of about 2.2 minutes. Surgical disciplines averaged about 10 minutes. — [IJCMPH, "Patient-doctor ratio across nine super speciality clinics"](https://www.ijcmph.com/index.php/ijcmph/article/view/5276)
- Other single-site Indian studies, found via search snippets whose exact source URLs I could not tie down: a Kolkata tertiary hospital (2023) with a mean consultation of 6.5 minutes against a mean wait of 98.6 minutes; a West Bengal government fever clinic with a mean doctor consultation of about 207 seconds (about 3.5 minutes); and a North India teaching hospital (2026, 255 patients, 20 specialties) where consultation was 12.8 minutes, under 5% of total visit time. These are listed in Gaps for verification.

**Workforce**
- India's doctor-to-population ratio is 1:811 (Health Ministry to Parliament, 2025). It assumes 80% of registered allopathic doctors and AYUSH practitioners are available. The WHO benchmark is 1:1000. Registered allopathic doctors numbered 13,86,150 (March–Aug 2025 replies), revised to 13,88,185 plus 7,51,768 AYUSH practitioners in Dec 2025. — [Medical Dialogues](https://medicaldialogues.in/news/health/doctors/indias-doctor-population-ratio-1811-govt-tells-parliament-159970); [Rajya Sabha PQ 267, 18 Mar 2025](https://rsdebate.nic.in/bitstream/123456789/759228/1/PQ_267_18032025_U2042_p396_p398.pdf); [Tribune](https://www.tribuneindia.com/news/india/one-doctor-for-every-811-people-nadda-tells-rs)

**Where outpatient care happens**
- NSS 75th round (2017–18): 69% of outpatient episodes were treated in private facilities (EPW analysis). The MoSPI/PIB release reports that private doctors or clinics treated 43% of ailments (41% rural, 44% urban). The two figures use different categories. — [EPW analysis via IIT Madras](https://hss.iitm.ac.in/ctap/wp-content/uploads/2022/05/SA_VRMuraleedharan_7Sept2020_Pages53-60-1.pdf); [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=1593246)

**Record and prescription quality**
- Indian prescription audits report illegibility of roughly 2% to 24%:
  - Rural Maharashtra tertiary hospital (2009–10): 23.9% illegible, 29.9% incomplete. — [PMC3562966](https://pmc.ncbi.nlm.nih.gov/articles/PMC3562966)
  - Northern India government medical college (2019, about 2,155 prescriptions): 2.32% illegible and 30.02% legible only with effort. — [PMC4017179](https://pmc.ncbi.nlm.nih.gov/articles/PMC4017179) (the exact mapping of this figure to this paper is unverified; see Gaps)
  - AIMS Mandya, Karnataka (187 prescriptions): 11% illegible, 20% barely legible. — [IJRMS](https://www.msjonline.org/index.php/ijrms/article/view/1978)
- In 2025, following a High Court order, the NMC told medical colleges that a legible prescription is part of the right to health under Article 21 of the Constitution. Colleges must set up sub-committees to monitor prescriptions and teach legible handwriting. — [Careers360](https://news.careers360.com/nmc-medical-colleges-directive-sub-committee-dtc-monitor-prescription-legible-handwriting-generic-drugs-right-to-health); [Business Standard](https://www.business-standard.com/health/nmc-asks-medical-colleges-to-form-panels-to-track-prescription-practices-125121601291_1.html)

### Inferences
- With 2–5 minute consults, an ambient scribe that needs 10–15 minutes of note review defeats itself. A tool where most structure comes from a fast keyword parser, with an AI call only for leftover text, fits short visits better. So does patient self-narration before the visit, because it moves history-taking out of the doctor's minutes.
- Most outpatient care is private, and much of it happens in small clinics. Enterprise-priced US scribes do not target this market.

### Gaps
- Exact source URLs for the Kolkata (6.5 min), West Bengal fever clinic (207 s) and North India 2026 (12.8 min) figures were not pinned down. Candidates are IJCMPH articles ([16572](https://www.ijcmph.com/index.php/ijcmph/article/download/16572/9846/86585), [12592](https://www.ijcmph.com/index.php/ijcmph/article/download/12592/7635/59820)) and [JCDR](https://www.jcdr.net/articles/PDF/18384/63538_CE[Ra1]_F(SS)_QC(KK_OM)_PF1(AG_OM)_PFA(AG_KM)_PN(KM).pdf).
- Irving 2017's India-specific figure is not quoted in any coverage. The widely repeated "2 minutes in India" claim needs checking against the paper's country table (doi 10.1136/bmjopen-2017-017902).
- No national figure for patients per OPD doctor per day, and no national EMR adoption rate for small clinics, was found.

## Q3. India's digital health push: ABDM, ABHA, NMC prescription rules

### Takeaway
ABDM now has about 94 crore ABHA IDs and more than 104–105 crore linked records (July 2026). The NMC requires legible, generic-name prescriptions, preferably typed. Even so, the actual clinical content still has to be captured at the point of care. In November 2026 the NHA chose an ambient voice scribe (EkaCare) for public facilities, so voice-to-structured-note is now government policy direction.

### Cited Findings
- As of 10 July 2026: more than 93.95 crore ABHA numbers, more than 105 crore linked health records, 5.33 lakh registered health facilities and 9.85 lakh registered healthcare professionals. — [PIB document, July 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jul/doc202676912801.pdf); [IBEF](https://www.ibef.org/news/ayushman-bharat-digital-mission-crosses-93-95-crore-abha-ids-strengthens-india-s-digital-healthcare-ecosystem); [News On AIR (104 crore)](https://newsonair.gov.in/over-104-crore-health-records-linked-to-over-93-crore-abha-accounts-says-govt/)
- Linked records doubled from 50 crore (Feb 2025) to 100 crore (May 2026) in about 15 months. — [News On AIR, 22 May 2026](https://newsonair.gov.in/ayushman-bharat-digital-mission-achieves-milestone-of-over-100-crore-health-records-linked-with-abha/)
- NMC Registered Medical Practitioner (Professional Conduct) Regulations 2023:
  - Prescribe by generic name, legibly and rationally.
  - Prescriptions "preferably" in capital letters, and typed and printed "as far as possible."
  - Violating the generic-prescribing rule can bring licence suspension of up to 30 days.
  - — [Medical Dialogues](https://medicaldialogues.in/health-news/nmc/how-to-write-a-prescription-check-out-nmcs-prescription-guidelines-for-doctors-115831); [Drishti IAS](https://www.drishtiias.com/daily-updates/daily-news-analysis/nmc-registered-medical-practitioner-professional-conduct-regulations-2023); [Telangana Today](https://telanganatoday.com/doctors-to-be-penalised-for-not-prescribing-generic-drugs-new-nmc-regulation)
- NHA ambient AI Voice Scribe (announced 11 Nov 2026), with EkaCare chosen as technology partner:
  - Produces structured notes covering complaints, history, medications, vitals, labs, diagnosis and plan, using specialty templates and FHIR output.
  - A verified doctor must review, edit and approve each note before it links to the patient's ABHA.
  - Supports more than 15 Indian languages, including code-switching.
  - Runs on NHA infrastructure (AWS) in an air-gapped environment.
  - No scale or time-saved figures were disclosed.
  - — [Analytics India Magazine](https://analyticsindiamag.com/ai-news/nha-selects-ekacare-for-ai-voice-scribe-in-public-health-facilities); [Outlook Business](https://www.outlookbusiness.com/spotlight/pr-wire/ekacare-selected-as-a-technology-partner-for-national-health-authoritys-ambient-ai-enabled-voice-scribe-solution-for-doctors)

### Inferences
- ABHA identity rails are already in place: about 94 crore IDs. What is missing is good structured content at the point of care. A signed SOAP note plus a typed, generic-name prescription directly supports NMC compliance and ABDM record-linking.
- The NHA's requirement that a doctor review and approve every note matches WisprMD's doctor sign-off model. WisprMD goes further: the AI never writes the Assessment or Plan.
- The NHA deal makes EkaCare the most important Indian competitor and also proves the category.

### Gaps
- I found no figure for how many ABHA-linked records are clinical OPD notes rather than lab reports or other record types.
- I did not check whether WhatsApp prescription sharing is addressed in any ABDM or NMC guidance.

## Q4. Multilingual reality: Hindi, regional languages, Hinglish code-switching

### Takeaway
Only about 10.6% of Indians speak English at all (Census 2011). Hindi is the mother tongue of 43.6% and is spoken in total by about 57%. Doctors document in English, but consultations happen in Hindi, regional languages and constant code-switching. Research from 2025–26 shows mainstream speech recognition breaks on code-mixed clinical speech.

### Cited Findings
- Census 2011: Hindi is the mother tongue of 52.8 crore people (43.63%). Counting second and third languages, Hindi reaches about 57.1% and English about 10.6%. English is a mother tongue for only about 0.02%. — [Wikipedia, citing Census 2011](https://en.wikipedia.org/wiki/List_of_languages_by_number_of_native_speakers_in_India); [Wikipedia: Multilingualism in India](https://en.wikipedia.org/wiki/Multilingualism_in_India)
- Census 2011: 26% of Indians are bilingual and 7% trilingual. Only about 12% of Hindi speakers are bilingual, and about half of those know English. — [Swarajya](https://swarajyamag.com/amp/story/insta/90-per-cent-hindi-80-per-cent-bengali-speakers-know-just-their-mother-tongues-reveals-census-data); [Wikipedia](https://en.wikipedia.org/wiki/Multilingualism_in_India)
- "ASR Under the Stethoscope" (arXiv, Dec 2025) tested IndicWhisper, Whisper-large-v3, Sarvam and Google STT on doctor-patient interviews in Kannada, Hindi and Indian English. Some systems that performed well on Indian English failed on code-mixed or vernacular speech. — [arXiv 2512.10967](https://arxiv.org/html/2512.10967v1)
- DASHA (arXiv, Mar 2026) studied code-switched Indic doctor-patient conversations and found that rapid turn-taking and overlapping speech make ambient extraction of medical conditions hard. — [arXiv 2603.06373](https://arxiv.org/abs/2603.06373)
- Sarvam AI / HealthPlix case study: Indian doctors switch between English, Hindi and regional languages mid-sentence, use Indian brand names for medicines, and use specialty shorthand. — [Sarvam AI](https://www.sarvam.ai/stories/HealthPlix)

### Inferences
- About 89% of Indians do not speak English. An English-only intake fails most patients, which supports WisprMD's Hindi Patient Screen.
- Ambient listening on a noisy, overlapping multi-speaker OPD is the hardest speech recognition setting. WisprMD's approach is different: the doctor dictates directly, there is one speaker, and patient narration happens separately on a locked screen. This avoids the diarization and overlap failures documented in the research. This is an inference, not a measured result.

### Gaps
- Census 2011 is the latest language data, because the 2021 census was delayed. I found no survey of what language Indian OPD consultations are actually conducted in, or how often code-switching occurs.

## Q5. Competitor landscape: pricing, languages, fit for Indian small clinics

### Takeaway
US and global ambient scribes cost about $39–$750+ per clinician per month. DAX/Dragon Copilot and Abridge are enterprise-priced and EHR-integrated, with English-output notes. Self-serve tools (Freed, Heidi, Nabla) cost about $39–$119 per month, and Heidi has a free tier. That is several times what many Indian GPs charge per day in consult fees (an inference). Indian players are EkaCare (EkaScribe, about $20–25 per month, Indic languages, NHA partner), Augnito (enterprise, quote-only) and HealthPlix (Sarvam-powered). None that I found combine single-speaker dictation, deterministic parsing, AI that never writes Assessment or Plan, a patient self-narration kiosk, and WhatsApp prescriptions.

### Cited Findings
**Global**
- Microsoft DAX Copilot / Dragon Copilot
  - Pricing is quote-only. Reported at about $600 per provider per month, or $500–$800+.
  - One source says Microsoft retired the legacy "Physician Practice" offer on 1 May 2026 and cut the list price by 57%. These pricing figures conflict across sources.
  - — [Commure pricing blog (vendor)](https://www.commure.com/blog-scribe/scribe-pricing); [IntuitionLabs](https://intuitionlabs.ai/articles/suki-vs-nuance-dax-vs-abridge-vs-freed)
- Dragon Copilot markets and languages
  - Announced 3 Mar 2025, with general availability in the US and Canada from May 2025, followed by the UK, Germany, France and the Netherlands.
  - A 2026 report says multilingual capture covers 58 languages.
  - India is not mentioned as a market.
  - — [Microsoft News](https://news.microsoft.com/source/2025/03/03/microsoft-dragon-copilot-provides-the-healthcare-industrys-first-unified-voice-ai-assistant-that-enables-clinicians-to-streamline-clinical-documentation-surface-information-and-automate-task/); [WinBuzzer, Mar 2026](https://winbuzzer.com/2026/03/06/microsoft-dragon-copilot-rural-hospitals-himss-2026-xcxwbn/)
- Abridge records encounters in 28 languages and always outputs an English note. Pricing is enterprise and quote-only. — [Abridge support](https://support.abridge.com/hc/en-us/articles/30235001206419-Record-an-Encounter-in-Multiple-Languages); [Commure](https://www.commure.com/blog-scribe/scribe-pricing)
- Freed
  - Historically a flat $99 per clinician per month, with a 7-day trial.
  - Some 2026 sources list tiers: Starter $39 (40 notes), Core $79, Premier $104–119. Sources conflict.
  - Supports 90+ languages.
  - — [Twofold pricing guide (competitor)](https://www.trytwofold.com/compare/freed-ai-pricing-2026-guide); [Sacra](https://sacra.com/c/freed/); [Plaud](https://www.plaud.ai/blogs/articles/heidi-ai-vs-freed-ai)
- Heidi Health
  - Permanent free tier with unlimited transcription but capped Pro Actions. Paid plans run from about $99 to $600+ per month.
  - Supports 110+ languages.
  - — [Heidi blog](https://www.heidihealth.com/blog/ai-medical-scribe-cost); [Plaud review](https://www.plaud.ai/blogs/articles/heidi-ai-scribe-review)
- Nabla: about $99–119 per month for Pro, with a free tier. — [Commure](https://commure.com/blog-scribe/best-ai-medical-scribes)
- Suki and DeepScribe: no public pricing (quote-only). — [Commure pricing blog](https://www.commure.com/blog-scribe/scribe-pricing)
- Market range overall: about $39 to $750 per clinician per month. — [Commure](https://www.commure.com/blog-scribe/scribe-pricing)

**India**
- EkaCare / EkaScribe
  - Ambient scribe built for noisy, crowded OPDs. ABDM-compliant and integrated with Eka EMR.
  - Supports Hindi, Tamil, Kannada, Gujarati and more, including code-switching. Runs on its own Parrotlet speech model and LLM.
  - Used by more than 1,000 private-practice doctors.
  - Reported subscription of $20–25 per month.
  - Chosen as the NHA's public-sector voice scribe partner in Nov 2026.
  - — [Digital Health News](https://www.digitalhealthnews.com/eka-care-launches-india-s-first-ai-medical-scribe-powered-by-its-own-purpose-built-llm-parrotlet-); [YourStory, Nov 2025](https://yourstory.com/2025/11/healthtech-startup-eka-care-ai-standardise-medical-records-doctor-patient); [Analytics India Magazine](https://analyticsindiamag.com/ai-news/nha-selects-ekacare-for-ai-voice-scribe-in-public-health-facilities)
- Augnito (Spectra): an Indian-origin medical voice AI. Pricing is subscription and enterprise, tiered by seats, quote-only. It claims to adapt to "global accents," but I found no Indian-language or Hinglish benchmarks. — [Capterra India](https://www.capterra.in/software/1153973/Augnito-Spectra); [G2](https://www.g2.com/products/augnito-spectra/pricing)
- HealthPlix (Indian EMR) uses Sarvam AI for multilingual clinical documentation. — [Sarvam AI](https://www.sarvam.ai/stories/HealthPlix)

### Inferences
**Where WisprMD differs, based on the cited features above**
1. **Single-speaker dictation instead of ambient listening.** This avoids the code-switch and overlap speech-recognition failures documented in Q4. It also avoids consent and privacy concerns about recording patients.
2. **Deterministic keyword parser first; Gemini only for leftover text.** This means lower cost per note and fewer places for AI to hallucinate. It may make sub-$5 per month pricing possible (unverified).
3. **AI never writes the Assessment or Plan.** Competitors generate a full note that the doctor reviews; the NHA/EkaCare model, for example, generates diagnosis and treatment plan. WisprMD keeps clinical judgment with the doctor by design.
4. **Patient Screen with Hindi self-narration.** This uses waiting time, which is 98 minutes in one Kolkata study, to collect history. That matters when consults last 2–5 minutes.
5. **WhatsApp prescription sharing plus a typed prescription.** This lines up with the NMC's "typed and printed" preference.

**Main threat:** EkaCare has government backing, Indic speech models and similar pricing. WisprMD's differentiation should rest on points 2–4, not on language support alone.

### Gaps
- Official, current pricing pages for Freed, Heidi, Nabla and DAX were not fetched directly. The figures come from comparison blogs, often written by competitors, and conflict with each other.
- No INR pricing was found for Augnito, HealthPlix or Practo's voice features. Practo's voice or AI scribe features were not researched.
- Other Indian AI scribe startups beyond EkaCare and Augnito were not identified with confidence.

## Q6. Evidence on AI scribe outcomes and risks (2024–2026)

### Takeaway
Randomized evidence from 2025 shows modest gains:
- About 10% less time-in-note with Nabla (UCLA RCT).
- About 0.36 hours per day saved in another trial.
- Lower work exhaustion.

The largest real-world deployment (Kaiser Permanente) reports about 15,800 hours saved across 2.5 million encounters. Error studies consistently find omissions and hallucinations, which makes clinician review mandatory.

### Cited Findings
**Outcomes**
- Lukac et al., UCLA RCT, *NEJM AI* (Nov 2025)
  - Design: 238 outpatient physicians across 14 specialties, randomized 1:1:1 to DAX Copilot, Nabla or usual care, Nov 2024–Jan 2025.
  - Primary outcome: Nabla cut time-in-note by 9.5% vs control. DAX showed no significant change.
  - Secondary outcomes: possible improvements in burnout and task load. The authors note "occasional inaccuracies" and say the results need multicenter confirmation.
  - — [UCLA Health](https://www.uclahealth.org/news/release/ucla-study-finds-ai-scribes-may-reduce-documentation-time); [PubMed](https://pubmed.ncbi.nlm.nih.gov/41497288/)
- Afshar et al., *NEJM AI* 2025 (stepped-wedge trial, 66 practitioners in 2 US states): documentation time fell by 0.36 hours per day with no loss of note quality, and work exhaustion decreased. — [News-Medical](https://www.news-medical.net/news/20251126/AI-tools-can-ease-documentation-burden-and-reduce-physician-burnout.aspx); [Consultant360](https://www.consultant360.com/exclusive/ambient-ai-scribes-linked-lower-work-exhaustion-multistate-pragmatic-trial)
- Kaiser Permanente / TPMG (NEJM Catalyst, June 2025)
  - 7,260 physicians used the scribe across about 2.5 million encounters (Oct 2023–Dec 2024), saving about 15,791 hours of documentation.
  - 88% said it improved visit interactions.
  - The top third of users accounted for 89% of activations.
  - — [AMA](https://ama-assn.org/practice-management/digital-health/ai-scribes-save-15000-hours-and-restore-human-side-medicine); [Becker's](https://www.beckershospitalreview.com/healthcare-information-technology/ai/16k-hours-saved-ambient-ai-scribes-at-kaiser-permanente/)

**Risks**
- UC Davis pilot (*JMIR Medical Informatics* 2026): reviewers examined 356 of 7,545 AI notes.
  - Error types: omissions 18%, hallucinations 11.5%, accidental inclusions 9.3%.
  - 5.3% of the notes reviewed were rated as posing serious or imminent risk.
  - The authors conclude that careful clinician review remains imperative.
  - — [eScholarship](https://escholarship.org/uc/item/9r89g3sp); [JMIR Med Inform](https://medinform.jmir.org/2026/1/e86474/PDF)
- Biro et al., JMIR 2025 research letter: 127 errors in 44 draft notes from two products; 70% of drafts had at least one error. — [JMIR](https://jmir.org/2025/1/e64993/PDF)
- Expert comment: AI scribes "fill gaps with plausible-sounding language," which can hide omissions. Reported hallucination rates are about 1–3% in some studies. — [Medical Economics, Dec 2025](https://medicaleconomics.com/view/are-ai-scribes-safe-)
- Suki researchers (vendor-affiliated) argue the standard PDQI-9 quality rubric misses LLM-specific errors, and that reviewers disagree on what counts as a hallucination. — [Fierce Healthcare](https://www.fiercehealthcare.com/ai-and-machine-learning/ai-scribe-adoption-grows-researchers-suki-challenge-industrys-quality)

### Inferences
- Time savings from ambient AI are real but modest (about 10%, or about 20 minutes a day), and they come from long US visits. In 2–5 minute Indian consults, review time could cancel out the savings.
- Hallucination and omission risk is the strongest argument for WisprMD's design:
  - The deterministic parser places the doctor's own words with no AI.
  - The AI never authors the Assessment or Plan.
  - A red-flag and gap review runs before sign-off, which targets omissions, the most common error type.
- WisprMD should not claim measured time savings until it has its own data.

### Gaps
- No RCT or outcome data on AI scribes in Indian OPDs was found, including EkaScribe's own outcome figures.
- The DAX work-exhaustion figure in the UCLA trial has a sign inconsistency between the abstract and secondary coverage. Do not cite it without checking the paper.
