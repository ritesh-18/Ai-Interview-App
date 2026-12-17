import type {
  ApplicantStatus,
  CallOutcome,
  InterviewStatus,
  Recommendation,
} from "./types";

export type Tone = "neutral" | "wine" | "coral" | "green" | "amber" | "red" | "blue";

export const APPLICANT_STATUS_META: Record<ApplicantStatus, { label: string; tone: Tone }> = {
  new: { label: "New", tone: "neutral" },
  interviewing: { label: "Interviewing", tone: "blue" },
  screened: { label: "Screened", tone: "wine" },
  callback: { label: "Call back", tone: "amber" },
  shortlisted: { label: "Shortlisted", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
  not_interested: { label: "Not interested", tone: "neutral" },
  wrong_number: { label: "Wrong number", tone: "red" },
  unreachable: { label: "Unreachable", tone: "amber" },
};

export const INTERVIEW_STATUS_META: Record<InterviewStatus, { label: string; tone: Tone }> = {
  initiated: { label: "Starting", tone: "neutral" },
  in_progress: { label: "In progress", tone: "blue" },
  processing: { label: "Analysing", tone: "amber" },
  completed: { label: "Completed", tone: "green" },
  failed: { label: "Failed", tone: "red" },
};

export const OUTCOME_META: Record<CallOutcome, { label: string; tone: Tone }> = {
  completed: { label: "Interview completed", tone: "green" },
  busy_callback: { label: "Busy: call back", tone: "amber" },
  wrong_number: { label: "Wrong number", tone: "red" },
  not_interested: { label: "Not interested", tone: "neutral" },
  incomplete: { label: "Incomplete", tone: "amber" },
  no_answer: { label: "No answer", tone: "amber" },
};

export const RECOMMENDATION_META: Record<Recommendation, { label: string; tone: Tone }> = {
  strong_yes: { label: "Strong yes", tone: "green" },
  yes: { label: "Yes", tone: "green" },
  maybe: { label: "Maybe", tone: "amber" },
  no: { label: "No", tone: "red" },
};

export function formatDuration(secs: number | null | undefined) {
  if (!secs && secs !== 0) return "—";
  const m = Math.floor(secs / 60);
  const s = Math.round(secs % 60);
  return m ? `${m}m ${s.toString().padStart(2, "0")}s` : `${s}s`;
}

export function formatClock(secs: number) {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return dateFormat.format(new Date(iso));
}

export function displayName(name: string | null | undefined) {
  return name?.trim() || "Unnamed applicant";
}

export function initials(name: string | null | undefined) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
