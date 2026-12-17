import type {
  Applicant,
  ApplicantInput,
  ApplicantStatus,
  Interview,
  InterviewChannel,
  InterviewUpdate,
  InterviewWithApplicant,
} from "../types";

export type ApplicantFilter = {
  q?: string;
  status?: ApplicantStatus;
};

export type InterviewFilter = {
  applicantId?: string;
  limit?: number;
};

export interface Repo {
  readonly kind: "supabase" | "local";

  listApplicants(filter?: ApplicantFilter): Promise<Applicant[]>;
  getApplicant(id: string): Promise<Applicant | null>;
  createApplicant(input: ApplicantInput): Promise<Applicant>;
  updateApplicant(id: string, input: ApplicantInput): Promise<Applicant | null>;
  deleteApplicant(id: string): Promise<void>;

  listInterviews(filter?: InterviewFilter): Promise<InterviewWithApplicant[]>;
  getInterview(id: string): Promise<Interview | null>;
  getInterviewByConversationId(conversationId: string): Promise<Interview | null>;
  createInterview(input: {
    applicant_id: string;
    channel: InterviewChannel;
  }): Promise<Interview>;
  updateInterview(id: string, update: InterviewUpdate): Promise<Interview | null>;
  deleteInterview(id: string): Promise<void>;
}

export const INTERVIEW_DEFAULTS: Omit<
  Interview,
  "id" | "applicant_id" | "channel" | "created_at" | "updated_at"
> = {
  status: "initiated",
  conversation_id: null,
  call_sid: null,
  started_at: null,
  duration_secs: null,
  call_outcome: null,
  recommendation: null,
  technical_score: null,
  communication_score: null,
  summary: null,
  call_successful: null,
  has_audio: false,
  data: {},
  rationales: {},
  transcript: [],
  error: null,
};

export const APPLICANT_DEFAULTS: Omit<Applicant, "id" | "created_at" | "updated_at"> = {
  full_name: null,
  phone: null,
  email: null,
  college: null,
  graduation_year: null,
  city: null,
  notice_period: null,
  preferred_language: "english",
  notes: null,
  status: "new",
};

export function matchesQuery(applicant: Applicant, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [applicant.full_name, applicant.phone, applicant.email, applicant.college, applicant.city]
    .filter(Boolean)
    .some((field) => String(field).toLowerCase().includes(needle));
}
