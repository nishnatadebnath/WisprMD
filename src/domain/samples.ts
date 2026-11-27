/** Synthetic Dictations for anyone trying WisprMD without Wispr Flow. Not real patients. */
export const SAMPLE_DICTATIONS: { title: string; text: string }[] = [
  {
    title: "Fully cued: chest pain (0 AI calls)",
    text:
      "Patient name Rajesh Menon, 52 year old male. Chief complaint chest pain since this morning. " +
      "History of present illness heavy central pressure going into the left arm, with sweating, about four hours, 7 out of 10. " +
      "Past medical history type 2 diabetes. Medications metformin 500 mg twice daily. Allergies none known. " +
      "Social history smokes ten cigarettes a day. Family history father had an MI at 60. " +
      "Vitals BP 150 over 95, pulse 104, sats 96 percent on room air. On examination uncomfortable, diaphoretic, chest clear.",
  },
  {
    title: "Mixed: knee pain (learns a cue)",
    text:
      "Thomas George, 67 year old man. Chief complaint right knee pain for two months. " +
      "Presenting with stiffness every morning for about ten minutes, worse climbing stairs, better with rest. " +
      "He takes amlodipine 5 mg for blood pressure. Allergies none. " +
      "On auscultation of the knee there is crepitus, mild effusion, no warmth.",
  },
  {
    title: "Narrative, Hindi/English: fever",
    text:
      "Patient ka naam Priya Sharma hai, 28 saal ki female. Teen din se fever hai, around 101, aur body ache bahut zyada hai, " +
      "especially joints mein. Kal raat se rash bhi aaya hai arms pe. No vomiting. Koi regular medicine nahi leti, " +
      "allergy to penicillin hai. Temperature 101.4, pulse 98, BP 110 over 70. Throat thoda red hai.",
  },
];
