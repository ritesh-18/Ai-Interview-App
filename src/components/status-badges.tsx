import {
  APPLICANT_STATUS_META,
  INTERVIEW_STATUS_META,
  OUTCOME_META,
  RECOMMENDATION_META,
} from "@/lib/format";
import type { ApplicantStatus, CallOutcome, InterviewStatus, Recommendation } from "@/lib/types";
import { Badge } from "./ui/primitives";

export function ApplicantStatusBadge({ status }: { status: ApplicantStatus }) {
  const meta = APPLICANT_STATUS_META[status] ?? APPLICANT_STATUS_META.new;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function InterviewStatusBadge({ status }: { status: InterviewStatus }) {
  const meta = INTERVIEW_STATUS_META[status] ?? INTERVIEW_STATUS_META.initiated;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function OutcomeBadge({ outcome }: { outcome: CallOutcome | null }) {
  if (!outcome) return <span className="text-xs text-muted">—</span>;
  const meta = OUTCOME_META[outcome];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function RecommendationBadge({ value }: { value: Recommendation | null }) {
  if (!value) return <span className="text-xs text-muted">—</span>;
  const meta = RECOMMENDATION_META[value];
  return (
    <Badge tone={meta.tone} dot={false} className="font-semibold">
      {meta.label}
    </Badge>
  );
}
