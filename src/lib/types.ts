export const APPLICANT_STATUSES = [
  "new",
  "interviewing",
  "screened",
  "callback",
  "shortlisted",
  "rejected",
  "not_interested",
  "wrong_number",
  "unreachable",
] as const;
export type ApplicantStatus = (typeof APPLICANT_STATUSES)[number];

export const LANGUAGES = ["english", "hindi"] as const;
export type PreferredLanguage = (typeof LANGUAGES)[number];

export type Applicant = {
  id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  college: string | null;
  graduation_year: number | null;
  city: string | null;
  notice_period: string | null;
  preferred_language: PreferredLanguage;
  notes: string | null;
  status: ApplicantStatus;
  created_at: string;
  updated_at: string;
};

export type ApplicantInput = Partial<
  Omit<Applicant, "id" | "created_at" | "updated_at">
>;

export const INTERVIEW_STATUSES = [
  "initiated",
  "in_progress",
  "processing",
  "completed",
  "failed",
] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

export type InterviewChannel = "web" | "phone";

export const CALL_OUTCOMES = [
  "completed",
  "busy_callback",
  "wrong_number",
  "not_interested",
  "incomplete",
  "no_answer",
] as const;
export type CallOutcome = (typeof CALL_OUTCOMES)[number];

export const RECOMMENDATIONS = ["strong_yes", "yes", "maybe", "no"] as const;
export type Recommendation = (typeof RECOMMENDATIONS)[number];

export type TranscriptTurn = {
  role: "agent" | "user";
  message: string;
  time_in_call_secs: number;
};

export type Interview = {
  id: string;
  applicant_id: string;
  channel: InterviewChannel;
  status: InterviewStatus;
  conversation_id: string | null;
  call_sid: string | null;
  started_at: string | null;
  duration_secs: number | null;
  call_outcome: CallOutcome | null;
  recommendation: Recommendation | null;
  technical_score: number | null;
  communication_score: number | null;
  summary: string | null;
  call_successful: string | null;
  has_audio: boolean;
  /** Post-call data collection values keyed by field id. */
  data: Record<string, unknown>;
  /** The model's rationale for each collected value. */
  rationales: Record<string, string>;
  transcript: TranscriptTurn[];
  error: string | null;
  created_at: string;
  updated_at: string;
};

export type InterviewWithApplicant = Interview & {
  applicant: Pick<Applicant, "id" | "full_name" | "phone" | "college" | "status"> | null;
};

export type InterviewUpdate = Partial<
  Omit<Interview, "id" | "applicant_id" | "created_at" | "updated_at">
>;
