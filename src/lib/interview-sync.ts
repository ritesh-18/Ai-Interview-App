import "server-only";
import { repo } from "./db";
import type { ElevenLabsConversation } from "./elevenlabs";
import {
  CALL_OUTCOMES,
  RECOMMENDATIONS,
  type ApplicantInput,
  type ApplicantStatus,
  type CallOutcome,
  type Interview,
  type InterviewStatus,
  type InterviewUpdate,
  type Recommendation,
  type TranscriptTurn,
} from "./types";

const STATUS_MAP: Record<ElevenLabsConversation["status"], InterviewStatus> = {
  initiated: "initiated",
  "in-progress": "in_progress",
  processing: "processing",
  done: "completed",
  failed: "failed",
};

function isEmpty(value: unknown) {
  return value === null || value === undefined || (typeof value === "string" && !value.trim());
}

function asInt(value: unknown, min: number, max: number): number | null {
  const n = typeof value === "string" ? Number.parseInt(value, 10) : Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function asEnum<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  const v = typeof value === "string" ? value.trim().toLowerCase() : "";
  return (allowed as readonly string[]).includes(v) ? (v as T) : null;
}

/** Turn an ElevenLabs conversation into the fields we store on an interview. */
export function conversationToUpdate(conversation: ElevenLabsConversation): InterviewUpdate {
  const results = conversation.analysis?.data_collection_results ?? {};
  const data: Record<string, unknown> = {};
  const rationales: Record<string, string> = {};
  for (const [key, result] of Object.entries(results)) {
    if (!isEmpty(result?.value)) data[key] = result.value;
    if (result?.rationale) rationales[key] = result.rationale;
  }

  const transcript: TranscriptTurn[] = (conversation.transcript ?? [])
    .filter((turn) => typeof turn.message === "string" && turn.message.trim())
    .map((turn) => ({
      role: turn.role === "user" ? "user" : "agent",
      message: turn.message!.trim(),
      time_in_call_secs: turn.time_in_call_secs ?? 0,
    }));

  const status = STATUS_MAP[conversation.status] ?? "processing";
  let outcome = asEnum<CallOutcome>(data.call_outcome, CALL_OUTCOMES);
  if (!outcome && status === "completed" && transcript.filter((t) => t.role === "user").length === 0) {
    outcome = "no_answer";
  }

  const start = conversation.metadata?.start_time_unix_secs;
  return {
    status,
    conversation_id: conversation.conversation_id,
    started_at: start ? new Date(start * 1000).toISOString() : null,
    duration_secs: conversation.metadata?.call_duration_secs ?? null,
    summary: conversation.analysis?.transcript_summary?.trim() || null,
    call_successful: conversation.analysis?.call_successful ?? null,
    has_audio: Boolean(conversation.has_audio),
    data,
    rationales,
    transcript,
    call_outcome: outcome,
    recommendation: asEnum<Recommendation>(data.recommendation, RECOMMENDATIONS),
    technical_score: asInt(data.technical_score, 1, 10),
    communication_score: asInt(data.communication_score, 1, 10),
    error:
      status === "failed"
        ? String(conversation.metadata?.termination_reason ?? "The call failed.")
        : null,
  };
}

const OUTCOME_TO_STATUS: Record<CallOutcome, ApplicantStatus> = {
  completed: "screened",
  busy_callback: "callback",
  wrong_number: "wrong_number",
  not_interested: "not_interested",
  incomplete: "callback",
  no_answer: "unreachable",
};

/** HR decisions are never overwritten by a later call result. */
const HR_DECISIONS: ApplicantStatus[] = ["shortlisted", "rejected"];

/**
 * Save the conversation on the interview, then fill any applicant details that
 * were missing and move the applicant's status along.
 */
export async function applyConversation(
  interview: Interview,
  conversation: ElevenLabsConversation,
): Promise<Interview> {
  const db = repo();
  const update = conversationToUpdate(conversation);
  const saved = (await db.updateInterview(interview.id, update)) ?? interview;

  if (saved.status !== "completed" && saved.status !== "failed") return saved;

  const applicant = await db.getApplicant(saved.applicant_id);
  if (!applicant) return saved;

  const patch: ApplicantInput = {};
  const d = saved.data;
  const fill = <K extends keyof ApplicantInput>(key: K, value: ApplicantInput[K] | null) => {
    if (isEmpty(applicant[key as keyof typeof applicant]) && !isEmpty(value)) patch[key] = value!;
  };
  // Only trust collected details when the right person was on the line.
  if (d.identity_confirmed !== false && saved.call_outcome !== "wrong_number") {
    fill("full_name", typeof d.candidate_name === "string" ? d.candidate_name.trim() : null);
    fill("college", typeof d.college === "string" ? d.college.trim() : null);
    fill("graduation_year", asInt(d.graduation_year, 1980, 2100));
    fill("city", typeof d.city === "string" ? d.city.trim() : null);
    fill("notice_period", typeof d.notice_period === "string" ? d.notice_period.trim() : null);
  }

  if (!HR_DECISIONS.includes(applicant.status)) {
    patch.status = saved.call_outcome
      ? OUTCOME_TO_STATUS[saved.call_outcome]
      : saved.status === "failed"
        ? "unreachable"
        : "screened";
  }

  if (Object.keys(patch).length) await db.updateApplicant(applicant.id, patch);
  return saved;
}
