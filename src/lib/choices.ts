// Mirrors common/enums.py in the API.

export type Choice = { value: string; label: string };

const c = (pairs: [string, string][]): Choice[] =>
  pairs.map(([value, label]) => ({ value, label }));

export const ROLES = c([
  ["CANDIDATE", "Candidate"],
  ["RECRUITER", "Recruiter"],
  ["ADMIN", "Admin"],
]);

export const NAME_TITLES = c([
  ["MR", "Mr."],
  ["MRS", "Mrs."],
  ["MS", "Ms."],
  ["MISS", "Miss"],
  ["DR", "Dr."],
  ["PROFESSOR", "Professor"],
  ["DOCTOR", "Doctor"],
  ["MADAM", "Madam"],
  ["MAIDEN", "Maiden"],
]);

export const INDUSTRIES = c([
  ["IT", "Information Technology"],
  ["Healthcare", "Healthcare"],
  ["Education", "Education"],
  ["Finance", "Finance"],
  ["Retail", "Retail"],
  ["Manufacturing", "Manufacturing"],
  ["Consulting", "Consulting"],
  ["Nonprofit", "Nonprofit"],
  ["Other", "Other"],
]);

export const COMPANY_SIZES = c([
  ["1-10", "1–10 employees"],
  ["11-50", "11–50 employees"],
  ["51-200", "51–200 employees"],
  ["201-500", "201–500 employees"],
  ["501+", "500+ employees"],
]);

export const HIRING_STATUSES = c([
  ["hiring", "Hiring"],
  ["not_hiring", "Not hiring"],
  ["paused", "Hiring paused"],
]);

export const REMOTE_OPTIONS = c([
  ["remote", "Remote"],
  ["hybrid", "Hybrid"],
  ["on_site", "On-site"],
]);

export const LEGAL_STATUSES = c([
  ["LLC", "Limited Liability Company"],
  ["Corporation", "Corporation"],
  ["Sole Proprietorship", "Sole Proprietorship"],
  ["Partnership", "Partnership"],
  ["Nonprofit", "Nonprofit"],
  ["Other", "Other"],
]);

export const BENEFITS = c([
  ["healthcare", "Healthcare"],
  ["paid_time_off", "Paid time off"],
  ["retirement_plan", "Retirement plan"],
  ["stock_options", "Stock options"],
  ["gym_membership", "Gym membership"],
  ["child_care", "Child care"],
  ["paid_parents_leave", "Paid parental leave"],
  ["other", "Other"],
]);

export const DOCUMENT_TYPES = c([
  ["terms_and_conditions", "Terms and conditions"],
  ["privacy", "Privacy"],
  ["other", "Other"],
]);

export const EMPLOYMENT_TYPES = c([
  ["full_time", "Full-time"],
  ["part_time", "Part-time"],
  ["contract", "Contract"],
  ["internship", "Internship"],
  ["temporary", "Temporary"],
]);

export const EXPERIENCE_LEVELS = c([
  ["entry", "Entry"],
  ["mid", "Mid"],
  ["senior", "Senior"],
  ["lead", "Lead"],
  ["executive", "Executive"],
]);

export const JOB_STATUSES = c([
  ["draft", "Draft"],
  ["open", "Open"],
  ["paused", "Paused"],
  ["closed", "Closed"],
]);

export const STAGE_TYPES = c([
  ["applied", "Applied"],
  ["screening", "Screening"],
  ["interview", "Interview"],
  ["offer", "Offer"],
  ["hired", "Hired"],
]);

export const APPLICATION_STATUSES = c([
  ["active", "Active"],
  ["hired", "Hired"],
  ["rejected", "Rejected"],
  ["withdrawn", "Withdrawn"],
]);

export const APPLICATION_SOURCES = c([
  ["portal", "Job portal"],
  ["linkedin", "LinkedIn"],
  ["referral", "Referral"],
  ["company_site", "Company website"],
  ["other", "Other"],
]);

export const FILE_TYPES = c([
  ["resume", "Resume"],
  ["cover_letter", "Cover letter"],
  ["portfolio", "Portfolio"],
  ["certificate", "Certificate"],
  ["other", "Other"],
]);

export const INTERVIEW_TYPES = c([
  ["phone", "Phone"],
  ["video", "Video"],
  ["on_site", "On-site"],
  ["technical", "Technical"],
]);

export const INTERVIEW_STATUSES = c([
  ["scheduled", "Scheduled"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
  ["no_show", "No show"],
]);

export const RECOMMENDATIONS = c([
  ["strong_no", "Strong no"],
  ["no", "No"],
  ["yes", "Yes"],
  ["strong_yes", "Strong yes"],
]);

export const NOTIFICATION_TYPES = c([
  ["application_received", "Application received"],
  ["application_updated", "Application updated"],
  ["application_withdrawn", "Application withdrawn"],
  ["interview_scheduled", "Interview scheduled"],
  ["interview_updated", "Interview updated"],
  ["interview_cancelled", "Interview cancelled"],
  ["interview_reminder", "Interview reminder"],
]);

export function label(choices: Choice[], value: string | null | undefined): string {
  if (!value) return "—";
  return choices.find((choice) => choice.value === value)?.label ?? value;
}
