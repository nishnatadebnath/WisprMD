# Go-to-Market and Launch Plan for WisprMD (clinician voice scribe, India first)

Research date: 30 November 2026. All dates are marked. Many growth numbers below are company-stated or analyst estimates (Sacra), not audited figures, and are flagged as such.

## 1. How did Indian clinician-facing startups acquire early doctors?

### Takeaway
The closest comparable, Eka Care, grew from free EMR to ~65,000 onboarded doctors with ~12,000 paying (~18%) by Nov 2025. It has also just become NHA's technology partner for a government ambient voice scribe (Nov 2026), so voice scribing in India now has a well-funded incumbent with government backing. Practo Ray (2009) won small private clinics through direct sales plus doctor-to-doctor referral, at about ₹999–1,999/month. Enterprise-first players (Augnito, Qure.ai) went through hospitals and government, not solo GPs.

### Cited Findings
**Eka Care (closest analogue: free EMR, then a paid AI scribe)**
- Nov 2025: ~65,000 doctors onboarded, ~12,000 on the paid model. Doctors tend to sign up free and later move to premium. Stated goal: 100,000 paid doctors "over the next couple of years". — [YourStory, Nov 2025](https://yourstory.com/2025/11/healthtech-startup-eka-care-ai-standardise-medical-records-doctor-patient) (via search summary; page returned 403 on fetch)
- EkaScribe pricing is about $20–25/month depending on usage. It is said to work in Hindi, Tamil, Kannada and Gujarati. — [YourStory, Nov 2025](https://yourstory.com/2025/11/healthtech-startup-eka-care-ai-standardise-medical-records-doctor-patient)
- Doctor counts over time: earlier coverage cited 5,000, then 7,500 doctors on the EMR. Eka's EMR page says "44K doctors onboarded since 2021" (undated). About 3,500 doctors registered with ABDM through Eka. — [Entrepreneur India](https://entrepreneur.com/article/434004); [Eka EMR page](https://www.eka.care/s/for-healthcare-providers/comprehensive-hmis-for-hospitals); [Eka ABDM page](https://info.eka.care/services/abdm-enabling-ecosystems)
- 13 Nov 2026: EkaCare was selected as technology partner for NHA's "Ambient AI-enabled Voice Scribe" for doctors in public health organisations under ABDM. Details:
  - Covers 15+ Indian languages, including mixed-language consultations.
  - Notes are FHIR-based and linked to the patient's ABHA.
  - Doctors sign in through HPR and must review and approve each note.
  - Runs in NHA's airgapped environment on AWS.
  - Follows the MedScribe Alliance API standard.
  - Its model was benchmarked on 6,550 real Indian consultations.
  - EkaScribe private-practice users: "more than 1,000 doctors".
  - This is a syndicated press release that Outlook did not verify. — [Outlook Business PR wire, Nov 2026](https://www.outlookbusiness.com/amp/story/spotlight/pr-wire/ekacare-selected-as-a-technology-partner-for-national-health-authoritys-ambient-ai-enabled-voice-scribe-solution-for-doctors)
- Note the conflict: "1,000+ EkaScribe doctors" (Nov 2026 PR) versus 12,000 paid Eka doctors (Nov 2025). The paid figure probably covers the whole Eka EMR, not just the scribe. — sources above

**Practo Ray**
- Launched May 2009 as cloud practice management. Early sales won adopters, and doctors who tried it recommended it to peers, so adoption spread gradually. Sold on annual contracts at ₹999 and ₹1,999/month. Did well with private doctors and smaller clinics. — [Franchise India, Sep 2015](https://www.franchiseindia.com/amp/wellness/Practo-A-tech-start-up-on-a-mission-to-help-mankind-live-healthier.5891)
- For the Practo directory (not Ray), Shashank ND described a large team going "street by street, city by city" to list doctors. By Aug 2014 Practo had 1,00,000 listed doctors. — [YourStory, Aug 2014](https://cwv.yourstory.com/2014/08/practo-growth-story)

**Lybrate**
- Doctors answered patient queries free, and the platform monetised paid consults plus an "Internet Handling Fee". It reported 80,000+ doctors in an early interview and "3 lakh+" doctors at its 2022 acquisition by Pristyn Care. A dispute over the acquisition and the founders' suspension followed. — [Entrepreneur India](https://entrepreneur.com/article/250758); [YourStory, Jun 2022](https://yourstory.com/2022/06/pristyn-care-ratan-tata-tiger-global-healthtech-platform-lybrate); [Entrepreneur India](https://www.entrepreneur.com/en-in/news-and-trends/healthtech-unicorn-pristyn-care-suspends-founders-of-lybrate/456150)

**Augnito (Indian medical voice AI)**
- Claims 8,000+ doctors across 150+ hospitals (2021 coverage said 4,000+). Named clients: Max, Medanta, Apollo (37 sites, 25 specialties), Breach Candy, Jaslok. Sells through enterprise or direct deals, plus a speech API/SDK for hospitals and independent practitioners. Claims 1–2 hours saved daily (company figure). — [IndiaAI](https://indiaai.gov.in/article/augnito-leveraging-voice-ai-to-transform-healthcare); [Free Press Journal](https://www.freepressjournal.in/lifestyle/ai-technology-in-healthcare-sector-is-growing-rapidly-says-entrepreneur-rustom-lawyer)
- India App Store tiers: ₹1,199 / ₹3,299 / ₹11,900, billing period not stated. — [App Store](https://apps.apple.com/in/app/augnito/id1526630374)

**Qure.ai**
- Pay-per-use pricing so low-volume and rural clinics can afford it. Sells to hospitals, non-profits and device makers, and leans on government tie-ups (NITI Aayog, BMC). Mint reported less than 5% of revenue came from India, and described private-sector AI uptake as slow. — [Inc42](https://inc42.com/startups/qure-ai-in-healthcare); [Mint via Magzter](https://www.magzter.com/nb/stories/newspaper/Mint-Hyderabad/QUREAI-EYES-GOVT-HEALTHCARE-TIEUPS-TO-SCALE-UP-IN-INDIA)

**Doceree (pharma-funded doctor reach)**
- Physician-only ad network. India launch March 2020, reaching about 2.35–3 lakh doctors through 30–35 doctors-only platforms. Clients include Cipla, Sun Pharma and GSK. Raised a $11M Series A (Apr 2022). — [Inc42](https://inc42.com/startups/doceree-gives-healthcare-marketing-a-21st-century-digital-makeover); [PR Newswire](https://prnewswire.com/news-releases/doceree-closes-11-million-series-a-funding-round-led-by-f-prime-capital-301517818.html)

### Inferences
- The proven Indian pattern is a free core tool for doctors, with an upsell or other monetisation (Eka, Lybrate). Expect free-to-paid conversion in the 10–20% range over time; Eka's ~18% is the only datapoint found.
- Pharma budgets are the main channel that already pays to reach Indian doctors. Doceree aggregated 30+ doctor platforms for pharma clients. A sizeable free WisprMD user base could become a pharma CME or sponsorship asset, but that brings conflict-of-interest and trust risks.
- Eka's NHA partnership means a government-hosted, likely free voice scribe will reach public-sector doctors. WisprMD should differentiate for private clinics on:
  - Wispr Flow's dictation quality across apps.
  - Sign-off by voice.
  - The patient-narration kiosk.
  - Sharing prescriptions over WhatsApp.
- WisprMD should also align with the MedScribe Alliance / FHIR / ABHA standards rather than compete with them.

### Gaps
- No sourced detail was found on early doctor acquisition at DocPrime (PolicyBazaar) or Medikabazaar, or on IMA chapter or CME-event tactics used by any specific startup.
- No sourced data was found on doctor WhatsApp or Telegram group growth tactics, KOL doctor programs, or medical-college ambassador programs at Indian startups.
- Practo Ray's early sales-team size and CAC were not found.

## 2. How did global AI scribes grow (Freed, Heidi, Abridge/DAX)?

### Takeaway
Freed (US) grew through bottom-up self-serve to an estimated $19–20M ARR by Mar–Apr 2025 and ~$33M by Aug 2026, though growth is slowing under price pressure. Heidi (Australia) used an unlimited free tier plus layered enterprise sales and reportedly reached ~$50M ARR in 24 months at a $900M valuation. Abridge went enterprise through Epic and is live at 300+ US health systems. The lesson for India is to lead with free/PLG for solo doctors, then layer enterprise sales.

### Cited Findings
**Freed**
- Pricing: $90/month with a 7-day free trial per VentureBeat; Sacra cites $99/month self-serve. — [VentureBeat](https://venturebeat.com/ai/freed-says-20000-clinicians-are-using-its-medical-ai-transcription-scribe-but-competition-is-rising-fast); [Sacra](https://sacra.com/research/freed-at-19m-arr/)
- ARR estimates (Sacra):
  - $1M (Oct 2023)
  - $13M (Oct 2024)
  - $19M (Mar 2025, +134% YoY)
  - ~$27M (end 2025, +66% YoY)
  - ~$33M (Aug 2026, +22% YTD)
  - The founder posted >$20M ARR in Apr 2025. — [Sacra](https://sacra.com/research/freed-vs-heidi-health/); [VentureBeat](https://venturebeat.com/ai/freed-says-20000-clinicians-are-using-its-medical-ai-transcription-scribe-but-competition-is-rising-fast)
- Clinicians: ~12,000 (Aug 2024), ~17,000 (early 2025), 26,000+ (later press). $30M Series A led by Sequoia in Mar 2025. Targets US small practices with fewer than 10 doctors. — [Sacra](https://sacra.com/research/freed-at-19m-arr/); [BusinessWire, Mar 2025](https://www.businesswire.com/news/home/20250305397400/en/Freed-Secures-30M-Series-A-Led-by-Sequoia-Capital-to-Free-Clinicians-from-Administrative-Burdens-with-AI-Assistant)
- Expanding into an AI receptionist (Front Desk, Apr 2026, also with a 7-day trial), coding and pre-charting. Sacra says the self-serve downmarket motion is "under the most pressure" from free bundled scribes and incumbent distribution. — [BusinessWire, Apr 2026](https://www.businesswire.com/news/home/20260414562168/en/Freed-Launches-Front-Desk-an-AI-Receptionist-That-Answers-Clinic-Calls-247); [Sacra](https://sacra.com/research/freed-vs-heidi-health/)

**Heidi Health**
- The free plan has unlimited transcription and standard templates, capped at 10 "Pro Actions" a month. The BAA is gated to the Practice tier. — [Heidi help center](https://intercom.help/heidi-health/en/articles/8885030-free-vs-pro-plans-cost-subscription); [Commure review, 2026](https://www.commure.com/blog-scribe/heidi-health-vs-commure-scribe)
- Paid pricing varies by source: Pro at $69 (help center), Pro at $90 (pricing page), Clinician at $150/month billed annually (third-party). — [Heidi help center](https://intercom.help/heidi-health/en/articles/8885030-free-vs-pro-plans-cost-subscription); [Heidi pricing](https://webflow.heidihealth.com/pricing)
- 79% of Heidi's Canadian clinicians use the free version. — [Canadian Healthcare Network](https://canadianhealthcarenetwork.ca/ai-scribe-colossus-down-under-gains-foothold-canada)
- Usage claims range from 1.5M to 3M consultations a week, plus 110+ languages and 190 countries (company claims, inconsistent). — [Heidi blog, Mar 2026](https://www.heidihealth.com/blog/free-ai-tools-for-healthcare); [Heidi AI instructions](https://www.heidihealth.com/ai-instructions)
- Sacra estimate: ~$50M ARR within 24 months (as of Mar 2026). $100M Series C at a $900M valuation. Enterprise sales layered on PLG; focuses on less-competitive ex-US markets. — [Sacra](https://sacra.com/research/freed-vs-heidi-health/)

**Abridge**
- Live at 300+ health systems and 100M+ conversations a year (company, Jun 2026). First "Pal" in Epic's partner program (2023). Contracted ARR of $117M (Q1 2025); Sacra estimates $100M ARR by May 2025. — [Abridge PR](https://abridge.com/press-release/patient-centered-clinician-intelligence-platform-keynote); [Sacra](https://sacra.com/research/abridge); [HIT Consultant, Aug 2026](https://hitconsultant.net/2026/08/17/abridge-expands-clinical-intelligence-agent-enterprise-wide-ehr/)

### Inferences
- Heidi's model fits Indian price sensitivity best: a generous free tier with paid "power actions", plus compliance features (BAA or DPDP processor agreement) reserved for clinic plans.
- Freed shows that a solo-doctor self-serve product can reach tens of millions in ARR. It also shows that solo-doctor markets get commoditised once incumbents bundle free scribes. In India, the equivalents are Eka's free tiers and the NHA scribe.

### Gaps
- No published trial-to-paid conversion rates, CAC or referral-program terms were found for Freed or Heidi.
- Nuance DAX figures were not researched for lack of tool budget.

## 3. Wispr Flow's growth and leverage points

### Takeaway
Wispr raised $280M at a $2B valuation (17 Aug 2026), reporting more than 150% quarter-on-quarter revenue growth and use at 125,000+ businesses. No public startup or partner program or public API was found, so "built on Flow" is a narrative asset more than a confirmed distribution channel.

### Cited Findings
- Funding rounds:
  - $30M Series A, Menlo, Jun 2025
  - $25M A-II, Nov 2025
  - $280M Series B at $2B, Menlo, 17 Aug 2026
  - ~$361M total. — [TechCrunch, Jun 2025](https://techcrunch.com/2025/06/24/wispr-flow-raises-30m-from-menlo-ventures-for-its-ai-powered-dictation-app/); [Fortune, Aug 2026](https://fortune.com/2026/08/17/wispr-2-billion-valuation-dictations-only-the-beginning/); [SiliconANGLE](https://siliconangle.com/2026/08/17/wispr-raises-280m-to-power-up-natural-speech-to-text-using-ai/)
- Revenue is up more than 150% in each of the last four quarters (company). Usage claims: 60B+ words dictated, 125,000+ businesses, "almost all Fortune 500". Android launched Feb 2026 with 375,000 waitlist sign-ups in under a week. — [The Next Web](https://thenextweb.com/news/wispr-series-b-280m-2bn-valuation-menlo-canto); [Reworked](https://www.reworked.co/ai-platforms/wispr-hits-2b-valuation-launches-canto-voice-model/)
- Sacra notes API and developer features as a potential revenue stream. This is commentary, not a launched program. — [Sacra](https://sacra.com/c/wispr)

### Inferences
- Pitch angle: WisprMD rides an existing habit, since doctors who already dictate everywhere with Flow get structured notes. Users bring their own Flow subscription, so there is no added speech-to-text cost.
- Worth pitching to Wispr as a vertical showcase or co-marketing case study, given the hackathon relationship.

### Gaps
- No Wispr Flow startup, partner or integration program, India pricing, or healthcare/HIPAA posture was found. Confirm directly with Wispr.

## 4. Channels: influencers, conferences, WhatsApp groups, ABDM/DHIS credibility

### Takeaway
ABDM integration is now table stakes for credibility: NHA's own scribe uses FHIR, ABHA linking and HPR login. DHIS cash incentives were confirmed only through 30 Jun 2025, and their 2026 status is unverified. No sourced evidence was found on Indian doctor-influencer, APICON or WhatsApp-group tactics.

### Cited Findings
- DHIS launched 1 Jan 2023 and was extended to 31 Dec 2023, then to 30 Jun 2025 "or until funds are available". HFR-registered clinics, hospitals, labs and digital solution companies are eligible, up to ₹4 crore per entity. Incentives are tied to ABHA-linked digital records, with a minimum-transaction threshold (one source cites 100/month). — [Digital Health News](https://www.digitalhealthnews.com/new-govt-extends-digital-health-incentive-scheme-by-another-year); [ICICI Lombard explainer](https://www.icicilombard.com/health-insurance/gov-schemes/blogs/digital-health-incentive-scheme-guide); [NewsOnAir](https://www.newsonair.gov.in/nha-extends-digital-health-incentives-scheme-till-31-dec-2023)
- NHA says it monitors DHIS and may change its continuation or budget. — [PIB (via search summary)](https://pib.gov.in/PressReleasePage.aspx?PRID=1945911)
- The NHA voice scribe uses HPR login, ABHA-linked FHIR notes and MedScribe Alliance APIs. — [Outlook Business PR, Nov 2026](https://www.outlookbusiness.com/amp/story/spotlight/pr-wire/ekacare-selected-as-a-technology-partner-for-national-health-authoritys-ambient-ai-enabled-voice-scribe-solution-for-doctors)
- KLAS: Indian EMR adoption is rising, partly because of ABDM and a new EMR certification program. — [KLAS, 2025](https://klasresearch.com/report/india-emr-2025-an-initial-look-at-adoption-in-a-rapidly-evolving-market/3650)

### Inferences
- Credibility path:
  1. Register in the ABDM sandbox as an HIP/HIU.
  2. Add HPR doctor login and ABHA scan/link.
  3. Export notes as FHIR.
  4. Adopt the MedScribe Alliance schema.
- Market DHIS only as "if active". Do not promise doctors incentive income.
- Hypotheses for channel tests (unsourced; to be validated):
  - Resident and medical-college WhatsApp groups for the student segment.
  - Short Instagram/YouTube Reels of a doctor dictating in Hinglish and getting a signed SOAP note in 30 seconds.
  - Booths or CME talks at IMA local branches or state conferences.
  - The public /demo tour as the main call to action.

### Gaps
- No primary-source current DHIS rate per transaction was found. The "₹20/transaction" figure could not be verified. Check abdm.gov.in/DHIS.
- No data was found on doctor influencers (reach or cost), APICON exhibitor costs or attendance, or doctor WhatsApp/Telegram group dynamics.

## 5. Pilot design: metrics, length, DPDP consent

### Takeaway
Measure documentation time per consult and time spent after hours, plus burnout or NPS. Expect large self-reported gains but only modest measured ones: TPMG reported about 1 hour/day saved, while a 5-hospital study measured 16 min/day. DPDP Rules were notified 13–14 Nov 2025, with core consent obligations due about 13 May 2027, so pilots with real patients should already follow DPDP-style notice and consent.

### Cited Findings
- TPMG (NEJM Catalyst, 2025): 15,791 hours saved over 63 weeks (about 1,794 workdays). Most users spent about 1 hour/day less on the computer. The top third of users accounted for 89% of activations and saw more than twice the savings per note. — [AMA](https://www.ama-assn.org/practice-management/digital/ai-scribe-saves-doctors-hour-keyboard-every-day)
- JAMA Netw Open (Oct 2025), multicenter, 30-day pre/post: burnout fell from 51.9% to 38.8%. — [PubMed](https://pubmed.ncbi.nlm.nih.gov/41037268/)
- MGB/UCSF, 5 hospitals: 13 min/day less EHR time and 16 min/day less documentation time (−3% and −10%). — [Mass General Brigham](https://www.massgeneralbrigham.org/en/about/newsroom/press-releases/ai-scribes-linked-to-modest-reductions-in-ehr-documentation-time)
- DPDP Rules timeline:
  - Notified 13/14 Nov 2025.
  - Rules 1, 2 and 17–21 apply immediately.
  - Consent-manager rule applies after 1 year (about 13 Nov 2026).
  - Core notice, consent and security obligations apply at 18 months (about 13 May 2027).
  - SPDI Rules 2011 continue in the interim. — [YourStory, Nov 2025](https://yourstory.com/2025/11/digital-personal-data-protection-dpdp-rules-2025-rollout-over-18-months); [Legal500](https://www.legal500.com/firms/237811-saga-legal/c-india/news-and-developments/the-privacy-timer-starts-now-analysing-the-dpdp-rules-and-its-18-month-countdown); [AZB](https://www.azbpartners.com/bank/update-indias-digital-personal-data-protection-framework-comes-into-effect/)

### Inferences
- Pilot template: 4–8 weeks with 5–10 doctors. Take a one-week baseline of manual note time, then measure:
  - Minutes per note.
  - Share of notes signed the same day.
  - After-hours documentation.
  - Correction edits per note.
  - AI calls per consult (cost).
  - Weekly active use.
  - Doctor NPS.
  - A 30-day burnout pulse.
- Expect a usage skew: TPMG's top third of users drove 89% of activations, so recruit heavy-volume OPD doctors.
- Consent and data handling for pilots:
  - Bilingual patient consent and notice at the kiosk, in plain language.
  - Purpose limitation and a retention limit.
  - Clinic as data fiduciary, WisprMD as data processor under a written agreement.
  - India data residency.
  - No model training on patient data without separate consent.
- Today's synthetic-data, browser-only demo should not take real patient data until those controls exist.

### Gaps
- No India-specific AI-scribe pilot outcomes were found. Specific DPDP rules for health or sensitive data were not confirmed (the Act does not have a separate "sensitive" category; verify with counsel).

## 6. Pricing models and expansion paths

### Takeaway
The Indian price anchor for an AI scribe is about ₹1,700–2,500 per doctor per month: EkaScribe at $20–25, NAIQ at ₹1,999. Global self-serve sits at $39–119. A freemium tier with a per-doctor monthly upgrade is the evidence-backed default. Pay-per-use (Qure.ai) suits low-volume clinics. Some Indian doctors prefer annual or one-time payments.

### Cited Findings
- EkaScribe: $20–25/month depending on usage. — [YourStory, Nov 2025](https://yourstory.com/2025/11/healthtech-startup-eka-care-ai-standardise-medical-records-doctor-patient)
- NAIQ MedScribe: ₹1,999–2,999 per doctor per month (vendor page). — [NAIQ](https://naiq-pr.pages.dev/)
- Global self-serve scribes: $39–119 per clinician per month. Enterprise platforms publish little pricing and sell multi-year contracts. — [ecorpit 2026 guide](https://ecorpit.com/ambient-ai-medical-scribes-india-build-vs-buy-dpdp-2026/)
- Practo Ray historically charged ₹999–1,999/month on annual contracts. — [Franchise India, 2015](https://www.franchiseindia.com/amp/wellness/Practo-A-tech-start-up-on-a-mission-to-help-mankind-live-healthier.5891)
- Among Indian doctors willing to pay, the preferred modes were one-time hardware (38%) and annual software subscription (34%). 74% were uncomfortable with government providing digital solutions or controlling the data. Small sample. — [Springer, 2023](https://link.springer.com/article/10.1007/s40622-023-00370-z)
- Expansion analogues:
  - Augnito has users in the UK, Australia, the Middle East and South Africa.
  - Heidi targets less-competitive ex-US markets.
  - Qure.ai earns most of its revenue outside India. — [IndiaAI](https://indiaai.gov.in/article/augnito-leveraging-voice-ai-to-transform-healthcare); [Sacra](https://sacra.com/research/freed-vs-heidi-health/); [Mint via Magzter](https://www.magzter.com/nb/stories/newspaper/Mint-Hyderabad/QUREAI-EYES-GOVT-HEALTHCARE-TIEUPS-TO-SCALE-UP-IN-INDIA)

### Inferences
- Suggested structure (hypothesis):
  - Free for students and residents.
  - Free solo tier capped at N signed notes a month.
  - "Pro" at about ₹999–1,499/month, undercutting Eka and NAIQ, with an annual discount (about 2 months free) to match the annual-payment preference.
  - Clinic plan per seat with a DPDP processor agreement and ABDM export.
  - Per-consult API pricing for telemedicine platforms and hospital chains.
- Expansion order supported by analogues:
  1. Indian hospital chains and telemedicine platforms through an API (the Augnito route).
  2. More Indian languages.
  3. Middle East, UK/Australia, and Southeast Asian / African English-plus-local-language markets.
  4. The US last, given Freed, Abridge and incumbent saturation.

### Gaps
- No public India conversion data by price point was found. Unit cost per consult (LLM plus Flow) needs WisprMD's own measurement.

## 7. Failure reasons of Indian health-tech SaaS for doctors and mitigations

### Takeaway
The documented barriers are cost sensitivity, workflow time burden, lack of IT staff or staff resistance, and distrust of government data control. Most small and mid-size Indian facilities still use paper. Private-sector AI uptake is described as slow, which pushed Qure.ai toward government and overseas revenue.

### Cited Findings
- Barriers include budget constraints, staff resistance, lack of IT staff, and the perception that EMRs are time-consuming. — [BMC Health Serv Res, May 2025 (Ujjain, n=105)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12087044/)
- Most small and mid-size Indian hospitals still document on paper; EMR penetration trails the US/UK (>90%). — [Bain, AI in Indian healthcare delivery](https://www.bain.com/insights/ai-in-indian-healthcare-delivery/) (via search summary)
- Constant code-switching in Indian consultations makes multilingual accuracy a key buying criterion. — [ecorpit 2026 guide](https://ecorpit.com/ambient-ai-medical-scribes-india-build-vs-buy-dpdp-2026/)
- Distrust of government data control: 74% of surveyed doctors. — [Springer, 2023](https://link.springer.com/article/10.1007/s40622-023-00370-z)
- Eka's own explainer on why Indian doctors don't use EMRs points to upfront cost and maintenance burden for small clinics. — [Eka Care](https://eka.care/services/why-arent-doctors-using-emr-in-india)
- Private AI uptake is slow, and Qure.ai earned less than 5% of revenue from India. — [Mint via Magzter](https://www.magzter.com/nb/stories/newspaper/Mint-Hyderabad/QUREAI-EYES-GOVT-HEALTHCARE-TIEUPS-TO-SCALE-UP-IN-INDIA)

### Inferences
- Mitigations that map to WisprMD features:
  - Zero data-entry burden: voice correction and sign-off.
  - Value for patients from day one: a printable or WhatsApp prescription.
  - No IT staff needed: browser-based, with a demo tour.
  - Hinglish accuracy as the headline.
  - A data-ownership message ("your clinic's data, not the government's") alongside optional ABDM export.
  - Free entry to overcome willingness-to-pay limits.

### Gaps
- No post-mortems of specific failed Indian doctor-SaaS startups were found.
