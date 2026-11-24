export const EDUCATION_LEVELS = ["Secondary school", "Diploma / vocational", "Bachelor's degree", "Master's degree", "Doctorate", "Other"];
export const GRADUATION_STATUSES = ["Graduated", "Currently studying", "Studies paused", "Did not complete"];
export const LANGUAGES = ["Dari", "Pashto", "English", "Persian", "Urdu", "Arabic", "Turkish", "French", "German", "Other"];
export const EXPERIENCE_AREAS = ["Technology & Software", "AI & Data", "Business & Finance", "Education", "Research & Writing", "Design & Creative", "Marketing & Communications", "Engineering", "Operations & Administration", "Customer Support", "Entrepreneurship", "Other"];
export const SKILLS = ["Python", "JavaScript", "Excel", "Research", "Writing", "Data analysis", "AI tools", "ChatGPT / LLM tools", "Graphic design", "Teaching", "Translation", "Critical thinking", "Fact checking", "Coding", "Customer support", "Project management"];
export const WORK_INTERESTS = ["AI Evaluation", "AI Data & Annotation", "Research & Fact Checking", "AI Safety & Testing", "Coding & Technical Evaluation", "Digital Operations", "Other Remote Digital Work"];
export const WEEKLY_HOURS = ["Less than 5 hours/week", "5–10 hours/week", "10–20 hours/week", "20+ hours/week"];

/** Employer-facing name: chosen alias if set, otherwise first name only. Never last name, never codes. */
export function employerDisplayName(p: { first_name: string; professional_display_name: string | null }) {
  const alias = p.professional_display_name?.trim();
  return alias || p.first_name.trim();
}

export type StageStatus = "completed" | "next" | "not-started" | "locked";
export function journeyStages(p: { onboarding_completed: boolean }, verification = "not_submitted") {
  const verified = verification === "verified";
  return [
    { key: "profile", label: "Profile", status: (p.onboarding_completed ? "completed" : "next") as StageStatus },
    { key: "verify", label: "Verify", status: (verified ? "completed" : p.onboarding_completed ? "next" : "locked") as StageStatus },
    { key: "train", label: "Train", status: (verified ? "next" : "not-started") as StageStatus },
    { key: "assess", label: "Assess", status: "locked" as StageStatus },
    { key: "certify", label: "Certify", status: "locked" as StageStatus },
    { key: "work", label: "Work", status: "locked" as StageStatus },
    { key: "earn", label: "Earn", status: "locked" as StageStatus },
  ];
}
