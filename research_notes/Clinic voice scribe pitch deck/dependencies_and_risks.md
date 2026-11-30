# WisprMD: Third-Party Dependencies, Costs, Risks and Fallbacks

Research date: 30 November 2026. All prices are as published or reported on that date unless another date is given. Third-party blog figures are marked as such. The INR conversion used in the arithmetic below is ~₹96 per US$, the rate one cited 2026 benchmark used ([Riverborn](https://riverborn.com/research/bangla-speech-to-text-benchmark)). It is approximate.

## 1. Wispr Flow (the only voice input)

### Takeaway
Wispr Flow is well funded (a $280M Series B at a $2B valuation, August 2026) and now runs on Mac, Windows, iOS and Android, with Hindi and a dedicated Hinglish model. It has a free tier capped at about 2,000 words/week on desktop. Pro costs $15/user/month. A HIPAA BAA is only offered on Growth ($23/user/month) and Enterprise. Wispr does not document any public API or SDK, so WisprMD can only use it as a keyboard or dictation layer.

### Cited Findings
- **Plans (official docs, Nov 2026, US list prices):**
  - Free: $0, "limited dictation". On Mac and Windows that means a 2,000-word weekly allowance with a 5,000-word maximum, resetting Sunday 12 a.m. PT. On iOS and Android there is a pooled weekly limit that the docs do not state.
  - Pro: $15/user/month or $144/user/year (works out to $12/month). Unlimited dictation.
  - Growth (dictation only): $23/user/month or $216/year ($18/month). Adds SAML SSO and "org-wide privacy and HIPAA controls".
  - Growth with Notetaker: $33/month or $312/year.
  - Enterprise: custom pricing. Adds SCIM, MDM, and "training always off".
  - Prices vary by region, with fixed prices in 24 currencies. — [Wispr docs: Flow plans](https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included)
- **HIPAA:** "HIPAA-ready handling with a signed BAA" is available only on Growth and Enterprise. An admin signs the BAA in the admin portal, and "additional eligibility restrictions apply". — [Wispr docs](https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included)
  - Third-party guides conflict on this: one says Pro includes HIPAA readiness. The official docs take precedence. — [eesel.ai summary via search](https://www.eesel.ai/blog/wispr-flow-pricing)
  - One commentator says Privacy Mode is off by default for individual Pro users. This is unverified. — [eesel.ai](https://www.eesel.ai/blog/wispr-flow-pricing)
  - The docs refer to a Trust Center at trust.wispr.ai for SOC 2 and security documentation. I did not verify what it contains. — [Wispr docs](https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included)
- **Platforms:** Mac, Windows, iOS and Android. Notetaker is Mac and Windows only. — [Wispr docs](https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included)
  - The Android app launched on 23 Feb 2026, with a floating bubble and an infrastructure rewrite that cut latency by 30%. — [remotework.business](https://remotework.business/2026/02/23/wispr-flow-launches-android-app-expands-ai-dictation-platform-globally/)
  - On iOS it works as a third-party keyboard. Linux and web versions are waitlisted. — [Wikipedia](https://en.wikipedia.org/wiki/Wispr_Flow)
- **Languages:** 104 languages, including Hindi. About 60% of dictations are not in English. — [Wikipedia](https://en.wikipedia.org/wiki/Wispr_Flow)
  - A dedicated Hinglish (Hindi-English code-switching) model was introduced with the Android launch. It outputs Romanised text rather than defaulting to Devanagari. — [AI Content Minds](https://aicontentminds.com/news/wispr-flow-android-app-ai-dictation/); [remotework.business](https://remotework.business/2026/02/23/wispr-flow-launches-android-app-expands-ai-dictation-platform-globally/)
- **Funding and longevity:**
  - $30M Series A (Menlo Ventures, 2025).
  - $25M extension (Notable Capital, Nov 2025), bringing the total to $81M.
  - $280M Series B led by Menlo at a reported $2B valuation (Aug 2026).
  - Company-reported revenue was about $3.8M from Jul 2024 to Jul 2025, with a payment rate around 19%.
  - — [Wikipedia](https://en.wikipedia.org/wiki/Wispr_Flow); [okara.ai](https://okara.ai/blog/how-wispr-flow-grew)
- **Known concerns:**
  - The company confirmed "the App can read the device user's keystrokes".
  - A review reported high resource use and startup delays.
  - The app needs an internet connection.
  - — [Wikipedia](https://en.wikipedia.org/wiki/Wispr_Flow)
- **API/SDK:** Neither the plans page nor Wikipedia mentions a developer API or SDK. — [Wispr docs](https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included); [Wikipedia](https://en.wikipedia.org/wiki/Wispr_Flow)

### Inferences
- **Cost per doctor:** $15/month (Pro) is enough for unlimited dictation. For US clinical use with PHI, the Growth tier at $23/month (~₹2,200) is needed for a BAA. That is roughly 4–9x the monthly Gemini cost estimated in section 3, so Wispr Flow is WisprMD's largest per-doctor running cost.
- **Free tier is not enough:** at 40 patients/day, 2,000 words/week is about 50 words per patient per week. That does not cover real clinical use, so doctors would need Pro.
- **Low lock-in:** Flow types into any focused text box, and WisprMD has no Flow-specific integration. Swapping to OS dictation or another dictation app needs no code change.
- **Longevity:** a $2B valuation and $361M total raised make a short-term shutdown unlikely. The main risks are price rises, tier changes (for example, HIPAA moving to a higher tier) and outages.

### Gaps
- No public status page or outage history for Wispr Flow was found. Wikipedia notes none.
- No India-specific (INR) price was found, only the statement that regional pricing exists.
- I did not verify a SOC 2 report or ISO certification. Check trust.wispr.ai.
- I found no statement on Indian data residency or DPDP Act compliance.

## 2. Fallbacks for voice input

### Takeaway
If Flow becomes unavailable or too costly, the zero-cost fallback is OS dictation, which needs no code change. If WisprMD later builds its own microphone input, cloud speech-to-text costs about $0.0025–0.008/min for general models. Sarvam is about ₹30/hour across 22 Indian languages, and AI4Bharat IndicConformer is a free, self-hostable open-source option for all 22 scheduled Indian languages.

### Cited Findings
- **Sarvam AI (India):**
  - Speech-to-text costs ₹30/hour for real-time, streaming and batch, or ₹45/hour with diarization. Billing is per second.
  - Saarika v2.5 is now listed as deprecated. The current model is Saaras V4, covering 22 Indian languages plus English.
  - Another figure is about ₹0.49/min pay-as-you-go (≈₹29.40/hour), or about $0.32/hour on AWS Marketplace.
  - — [Smallest.ai summary](https://smallest.ai/blog/sarvam-ai-speech-to-text-pricing); [MarkTechPost, 26 Sep 2026](https://www.marktechpost.com/2026/09/26/sarvam-ai-releases-saaras-v4-a-speech-to-text-model-for-all-22-indian-languages-and-global-english/); [alphasignal](https://alphasignal.ai/news/sarvam-dictate-beats-gemini-on-indian-languages-at-0-33-an-hour)
  - In a Bangla-only benchmark, Saarika v2.5 had the lowest error rate on recorded audio (6.9% CER), at about $0.36/hour. — [Riverborn](https://riverborn.com/research/bangla-speech-to-text-benchmark)
- **Google Cloud Speech-to-Text (Chirp, V2):**
  - $0.016/min for the first 500k minutes/month, with lower tiers above that.
  - The dynamic batch tier is about $0.004/min (third-party figure).
  - Medical models (V1) cost $0.078/min.
  - — [Google pricing](https://cloud.google.com/speech-to-text/pricing?authuser=1); [Sully.ai comparison](https://www.sully.ai/blog/speech-to-text-api-pricing)
- **Other speech-to-text APIs (third-party 2026 comparisons; sources conflict):**
  - **OpenAI:** gpt-4o-transcribe about $0.006/min. gpt-4o-mini-transcribe about $0.003/min, reportedly shutting down 26 Feb 2027.
  - **Deepgram Nova-3:** $0.0043/min batch per one source, or $0.0077/min standard streaming (about $0.46/hour) with a promotional rate around $0.0048.
  - **AssemblyAI Universal-2:** about $0.0025/min.
  - **ElevenLabs Scribe:** about $0.0037/min, including Scribe v2 Medical batch.
  - **Amazon Transcribe Medical:** $0.075/min.
  - — [Sully.ai](https://www.sully.ai/blog/speech-to-text-api-pricing); [convertaudiototext](https://convertaudiototext.com/blog/speech-to-text-api-pricing-2026); [perkstack](https://perkstack.co/blog/cheapest-speech-to-text-api)
- **AI4Bharat IndicConformer:**
  - Open-source speech recognition for all 22 official Indian languages, under the MIT licence per the GitHub repo.
  - The Hindi model is a 120M-parameter Conformer-Large. A 600M multilingual version also exists.
  - One community GGUF conversion lists CC-BY-4.0 instead, so the licence needs checking.
  - That community conversion reports 13.5% WER on Kathbath Hindi.
  - — [GitHub AI4Bharat](https://github.com/AI4Bharat/IndicConformerASR); [HF 600M](https://huggingface.co/ai4bharat/indic-conformer-600m-multilingual); [HF GGUF](https://huggingface.co/Singla0009/IndicConformer-GGUF)
  - It is also listed on the Government of India's AIKosh model repository. — [AIKosh](https://aikosh.indiaai.gov.in/home/models/details/aibharat_indicconformer_600m_multi.html)

### Inferences
- **Speech-to-text cost estimate (my assumption, not sourced):** say the doctor dictates 2–5 minutes per patient, 40 patients/day, 26 days/month. That is 2,080–5,200 audio minutes a month.
  - Sarvam at ₹30/hour: about ₹1,040–2,600 a month.
  - gpt-4o-transcribe at $0.006/min: about $12.5–31.
  - Deepgram at $0.0043–0.0077/min: about $9–40.
  - All of these are in the same range as a Wispr Pro seat. Building in-house voice input would not save much money. Its value would be removing a single-vendor dependency, plus Indian-language accuracy (Sarvam, IndicConformer).
- **Self-hosting:** Whisper or IndicConformer on the clinic's own or Indian-hosted servers avoids sending audio to foreign processors, which helps the DPDP and data-residency story. It costs GPU or ops effort.

### Gaps
- **OS dictation Hindi support** (macOS/iOS Dictation, Windows Voice Typing, Android Gboard): no source was retrieved in this session. Verify against Apple, Microsoft and Google support pages before claiming Hindi support on a slide.
- **Bhashini API:** no pricing, free-tier or access terms were retrieved.
- **Whisper self-hosting costs:** not researched with sources.
- **Deepgram Nova-3 Medical:** no official price found. Only general Nova-3 figures, which conflict.

## 3. Gemini API: pricing, limits, data use, HIPAA, deprecations, cost per consultation

### Takeaway
WisprMD's default model `gemini-3.5-flash-lite` costs $0.30 input / $2.50 output per 1M tokens on the paid tier. Each call (1.5k tokens in, 500 out) therefore costs about $0.0017. A doctor seeing 40 patients/day costs about $0–5.30/month (≈₹0–510). The fallback `gemini-4-hydrogen` costs about 3.5x more per call. The free tier must not be used for patient data, because Google uses free-tier data to improve its products. In the US, PHI requires Vertex AI (now "Gemini Enterprise Agent Platform") under Google Cloud's BAA, not AI Studio keys.

### Cited Findings
- **Paid-tier prices per 1M tokens (official, Nov 2026):**

  | Model | Input | Output | Notes |
  |---|---|---|---|
  | `gemini-3.5-flash-lite` | $0.30 (text/image/video/audio) | $2.50 | |
  | `gemini-3.1-flash-lite` | $0.25 | $1.50 | |
  | `gemini-2.5-flash-lite` | $0.10 | $0.40 | |
  | `gemini-3.8-flash` / `gemini-3.6-flash` | $0.75 | $3.75 | Rising to $1.50 / $7.50 from 1 Jan 2027 |
  | `gemini-4-hydrogen` | $1.50 | $7.50 | |

  — [Google AI Studio pricing](https://aistudio.google.com/docs/pricing)
- **Free tier:** all of these models are "Free of charge" on the free tier. Free-tier content "used to improve products: Yes"; paid tier: "No". — [Google AI Studio pricing](https://aistudio.google.com/docs/pricing)
- **Rate limits:**
  - The official docs say limits are per project. On top of RPM and TPM limits there are spend-based limits. Tier 1 requires a linked billing account. — [Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
  - A third-party report from Oct 2026 puts the free tier for Gemini 3.8 Flash at 5 RPM and 20 requests/day. Google now shows limits per project in the AI Studio console rather than in a public table. This is unverified. — [imisofts](https://imisofts.com/blog/gemini-api-free-tier-limits/); [aipromptshub](https://aipromptshub.co/blog/gemini-api-free-tier-rate-limits)
- **Deprecation cadence (official deprecations page):**
  - `gemini-2.0-flash` and `gemini-2.0-flash-lite`: released Feb 2025, shut down 1 Jun 2026 (about 16 months).
  - `gemini-2.5-flash`: released Jun 2025, shuts down 1 Dec 2026. Requests auto-route to `gemini-3.5-flash-lite`.
  - `gemini-3.1-flash-lite`: released 7 May 2026, shutdown 7 May 2027 (12 months).
  - Preview models were retired after about 2–6 months.
  - `gemini-3.5-flash-lite` (released 21 Jul 2026) and `gemini-4-hydrogen` (released 12 Nov 2026) have "No shutdown date announced".
  - Listed dates are the "earliest possible dates", with "advance notice" promised but no fixed notice period.
  - — [Gemini deprecations](https://aistudio.google.com/docs/deprecations)
- **HIPAA:**
  - Google Cloud's BAA covers a named list of services, including generative AI on Agent Platform (formerly Vertex AI).
  - Customers must not use non-covered products, or pre-GA offerings, with PHI.
  - A vendor guide (Jul 2026) says Vertex AI was renamed Gemini Enterprise Agent Platform and is HIPAA-eligible. It also says Google AI Studio is not covered by the BAA. That AI Studio point comes from the vendor, not Google's list.
  - — [Google Cloud HIPAA](https://docs.cloud.google.com/docs/security/compliance/hipaa); [Google Cloud BAA](https://cloud.google.com/terms/hipaa-baa); [Aptible](https://aptible.com/hipaa-compliant-ai-tools/gemini-baa)

### Inferences (arithmetic from the official prices above)
- **Default model, per call:** 1,500 × $0.30/1M = $0.00045, plus 500 × $2.50/1M = $0.00125, so **$0.0017 per call (≈₹0.16)**.
- **Per consultation (0–3 calls):** $0 to $0.0051 (≈₹0–0.49).
- **Doctor at 40 patients/day, 26 working days (1,040 consultations/month):**
  - 0 calls: $0.
  - 1 call average: $1.77/month (≈₹170).
  - 1.5 calls average: $2.65 (≈₹255).
  - 3 calls, worst case: $5.30 (≈₹510).
  - On a 30-day month the worst case is $6.12.
- **Fallback `gemini-4-hydrogen`:** $0.00225 + $0.00375 = **$0.006/call**, about 3.5x the default. Even if every call fell back, 3 calls × 1,040 consultations comes to $18.72/month (≈₹1,800).
- **If needed, cheaper Google models:**
  - `gemini-2.5-flash-lite`: $0.00035/call, so a worst case of about $1.09/month. No shutdown date is announced.
  - `gemini-3.1-flash-lite`: $0.00113/call. It retires May 2027.
- **AI calls should fall over time:** the Learned Cues parser handles more of the doctor's phrasing, so AI cost shrinks toward the "Review only" floor of 1 call per consultation, about $1.77/month.
- **Implications:**
  - AI cost is small next to the Wispr seat ($15–23/month).
  - The cost risk is mainly the price trend: Flash prices double on 1 Jan 2027, and each new Flash-Lite generation has cost more (2.5 at $0.10/$0.40, 3.1 at $0.25/$1.50, 3.5 at $0.30/$2.50).
  - The availability risk is the roughly 12–16-month model life cycle. Model IDs need to be configurable, which they already are via the default/fallback setup.
- **Compliance flag:** a production deployment with real patient data must use a billed (paid-tier) key, or Vertex AI with a BAA in the US. A free-tier AI Studio key lets Google use the content to improve its products.

### Gaps
- Official per-model paid-tier RPM/TPM figures for `gemini-3.5-flash-lite` were not retrieved.
- Vertex AI pricing for the same models was not checked. It is usually the same as or close to Gemini API pricing, but that is unverified.
- Google Cloud India-region data residency for Gemini was not researched.
- The final ~18k characters of the pricing page were not read. They may cover batch or caching discounts.

## 4. Alternative LLMs if Gemini becomes costly or unavailable

### Takeaway
Comparable small models now cost the same as or less than `gemini-3.5-flash-lite`. Third-party sources report Claude Haiku 5.5 at $0.10/$0.50, GPT-6 Luna at $0.10/$0.50 and GPT-5 mini at $0.25/$2.00. Switching providers is therefore a low cost risk, though each needs prompt re-validation.

### Cited Findings
- **Claude Haiku 5.5:** $0.10 input / $0.50 output per 1M tokens for prompts up to 100K tokens. Above 100K it is $0.50/$2.50. Batch is half price. — [justinmckelvey.com](https://justinmckelvey.com/blog/claude-haiku-5-5); [technology.org, 8 Oct 2026](https://www.technology.org/2026/10/08/claude-haiku-5-5-anthropic-price-benchmarks/)
- **Claude Haiku 4.5:** $1/$5. — [maximem.ai](https://www.maximem.ai/blog/claude-api-pricing-2026)
- **OpenAI** (all third-party figures):
  - GPT-6 Luna: reportedly $0.10/$0.50. — [dev.to, Oct 2026](https://dev.to/scorpion4ik26lang/claude-api-pricing-per-million-tokens-all-models-oct-2026-2am2)
  - GPT-5.4 Mini: $0.75/$4.50. — [tech-insider](https://tech-insider.org/claude-haiku-vs-gemini-flash-vs-gpt-5-4-mini-2026/)
  - GPT-5 mini: $0.25/$2.00. — [langcopilot](https://langcopilot.com/claude-haiku-4-5-vs-gpt-5-mini-pricing)
- These figures come from third-party blogs that disagree in places. Verify against anthropic.com and openai.com before quoting on a slide. — [compareai.today, Nov 2026](https://compareai.today/blog/ai-api-pricing-november-2026)

### Inferences (same 1.5k-in / 500-out call)
- **Haiku 5.5:** $0.0004/call, so a worst case of about $1.25/month for 40 patients/day.
- **GPT-5 mini:** $0.0014/call, about $4.29/month.
- **GPT-5.4 Mini:** $0.0034/call, about $10.70/month.
- **Implications:**
  - A multi-provider abstraction (the @google/genai calls behind one interface) would let WisprMD switch providers when prices change.
  - Open-weight models (Gemma, Llama, Qwen) or Sarvam LLMs could be self-hosted for data residency.

### Gaps
- I did not retrieve official prices from Anthropic or OpenAI pages. The claude-api reference was not consulted.
- Sarvam LLM API prices and self-hosted open-weight model costs (GPU per hour) were not researched.

## 5. Hosting (Vercel) and WhatsApp

### Takeaway
Vercel Hobby is free and Pro is $20/user/month, which includes a $20 usage credit. The app is also portable to Docker. wa.me click-to-chat links are free and send nothing from WisprMD's servers. Automated sending would need the WhatsApp Business Platform, which costs about ₹0.86 per marketing message and ₹0.115 per utility message in India (2026), plus GST and provider fees.

### Cited Findings
- **Vercel:** Hobby is free, for personal projects. Pro is $20/user/month, includes a $20 monthly usage credit, and bills overage on demand. — [Vercel pricing](https://vercel.com/pricing?gad=1); [Vercel Pro plan docs](https://vercel.com/docs/plans/pro-plan)
- **WhatsApp Business Platform, India:**
  - Marketing messages cost about ₹0.8631 each from 1 Jan 2026, up about 10% from ₹0.7846.
  - Utility messages cost about ₹0.115, with changes tied to 1 Oct 2026.
  - There are reports of 1,000 free service messages per number each month.
  - BSP fees and GST are charged on top.
  - Some vendor posts list higher figures (₹1.09 marketing / ₹0.145 utility).
  - — [Meta pricing docs](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing); [MyOperator](https://myoperator.com/blog/whatsapp-business-api-pricing-india-2026); [AiSensy](https://m.aisensy.com/blog/whatsapp-api-new-pricing/)

### Inferences
- **Click-to-chat today:** wa.me links have no cost and no vendor contract. The doctor's own WhatsApp sends the message. WisprMD is not a WhatsApp Business processor.
- **Automating later:** sending 40 prescriptions/day as utility messages would cost about 40 × 26 × ₹0.115 ≈ ₹120/month per doctor before GST and provider fees.

### Gaps
- Whether Vercel Hobby is restricted to non-commercial use was not confirmed in the retrieved results.
- Vercel's BAA availability (needed for US PHI) was not researched.
- Indian-region hosting options were not researched.

## 6. Regulatory dependencies (India and US)

### Takeaway
India's DPDP Rules 2025 were notified on 13 Nov 2025 and come into force in phases. The consent-manager framework started on 13 Nov 2026, and most obligations (notice, security safeguards, breach reporting, rights) apply from about 13 May 2027. CDSCO's 2025–26 guidance on medical device software says clinical decision support may count as a medical device. That supports WisprMD's design choice that AI never writes the Assessment or Plan. In the US, every vendor touching PHI needs a BAA: Wispr Growth or Enterprise, Google Cloud/Vertex, and the hosting provider.

### Cited Findings
- **DPDP Rules 2025:**
  - Notified 13 Nov 2025. The Data Protection Board provisions applied immediately.
  - Rule 4 (Consent Manager registration) commences 13 Nov 2026.
  - Most substantive duties apply from 13 May 2027 (18 months after notification).
  - Sources conflict on when penalties begin.
  - The Gazette references are G.S.R. 843(E) (commencement) and G.S.R. 846(E) (Rules).
  - — [Wikipedia: DPDP Rules 2025](https://en.wikipedia.org/wiki/Digital_Personal_Data_Protection_Rules,_2025); [dpdpactindia.com timeline](https://www.dpdpactindia.com/timeline.html); [lowerplane](https://lowerplane.com/blog/dpdp-rules-timeline-2026-2027/)
- **CDSCO:**
  - A draft guidance on medical device software was issued on 21 Oct 2025. A later final version, CDSCO/MD/GD/MDSW/01/2026, applies the existing Medical Devices Rules 2017 to software rather than creating new controls.
  - Software performing "clinical decision support … treatment recommendation" may fall under MDR 2017. Higher-risk software in critical scenarios is likely to be Class C or D.
  - The guidance says diagnostic decision-support software in facilities should support ABDM-compliant health record generation, consent controls, and traceability to registered facilities and professionals.
  - — [India Briefing](https://www.india-briefing.com/news/cdsco-draft-guidance-medical-software-40691.html); [Conventus Law](https://conventuslaw.com/report/india-medical-device-as-software-has-cdsco-guidance-changed-the-rules/); [Freyr](https://www.freyrsolutions.com/index%2Ephp/blog/samd-regulation-in-india-cdsco-classification-class-a-d-registration-requirements-emerging-market-strategy)
- **US HIPAA:**
  - Google's BAA covers only its listed Covered Services. — [Google Cloud BAA](https://cloud.google.com/terms/hipaa-baa)
  - Wispr's BAA is available on Growth and Enterprise only. — [Wispr docs](https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included)

### Inferences
- **Scribe vs device:** WisprMD's AI only places dictation, flags gaps and drafts follow-up questions. It never writes the Assessment or Plan, and the doctor signs off. That positions it as a documentation tool rather than CDS under CDSCO. However, the Review step (red flags and gaps) is the feature closest to "clinical decision support" and should be framed carefully.
- **DPDP timeline:** the hackathon's localStorage model keeps data on the device, which minimises processing. A hosted version would make the operator a Data Fiduciary, with full DPDP duties from May 2027. Sending dictation text to Gemini, a foreign processor, would need consent and notice.

### Gaps
- I found no health-specific DPDP provisions. The DPDP Act has no separate "sensitive data" category, but this was not verified in this session.
- ABDM/HFR/HPR integration requirements for EMR vendors were not found. Check NHA ABDM sandbox documentation.
- Whether the final CDSCO medical device software guidance (2026) is in force was not confirmed. The sources conflict on timing.
