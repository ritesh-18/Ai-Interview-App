import { connection } from "next/server";
import clsx from "clsx";
import { ArrowLeft, Download, Loader2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DecisionButtons, DeleteButton } from "@/components/applicant-actions";
import { SyncButton } from "@/components/client-bits";
import { ApplicantStatusBadge, InterviewStatusBadge, OutcomeBadge, RecommendationBadge } from "@/components/status-badges";
import { Badge, Card, CardHeader, ScoreMeter, Skeleton, buttonClass } from "@/components/ui/primitives";
import { DATA_FIELD_LABELS } from "@/lib/agent-config";
import { repo } from "@/lib/db";
import { displayName, formatClock, formatDate, formatDuration, formatValue } from "@/lib/format";
import type { Applicant, Interview } from "@/lib/types";

export default function InterviewPage(props: PageProps<"/interviews/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/interviews" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-wine-800">
        <ArrowLeft className="size-4" aria-hidden /> Interviews
      </Link>
      <Suspense fallback={<Skeleton className="h-[70vh] rounded-2xl" />}>
        <InterviewDetail params={props.params} />
      </Suspense>
    </div>
  );
}

/** Details we compare with what was on file before the call. */
const CAPTURED: { key: string; onFile?: keyof Applicant }[] = [
  { key: "candidate_name", onFile: "full_name" },
  { key: "college", onFile: "college" },
  { key: "graduation_year", onFile: "graduation_year" },
  { key: "city", onFile: "city" },
  { key: "notice_period", onFile: "notice_period" },
  { key: "notice_period_days" },
  { key: "current_status" },
  { key: "interview_language" },
  { key: "identity_confirmed" },
  { key: "callback_time" },
];

async function InterviewDetail({ params }: { params: PageProps<"/interviews/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const db = repo();
  const interview = await db.getInterview(id);
  if (!interview) notFound();
  const applicant = await db.getApplicant(interview.applicant_id);

  const pending = interview.status === "initiated" || interview.status === "in_progress" || interview.status === "processing";
  const isSample = interview.data.sample === true;
  const d = interview.data;
  const text = (key: string) => (typeof d[key] === "string" && d[key] ? (d[key] as string) : null);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow text-coral-600">
            {interview.channel === "phone" ? "Phone interview" : "Browser interview"} · {formatDate(interview.started_at ?? interview.created_at)}
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-wine-900 sm:text-3xl">
            {applicant ? (
              <Link href={`/applicants/${applicant.id}`} className="hover:underline">
                {displayName(applicant.full_name)}
              </Link>
            ) : (
              "Deleted applicant"
            )}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <InterviewStatusBadge status={interview.status} />
            {interview.call_outcome && <OutcomeBadge outcome={interview.call_outcome} />}
            {applicant && <ApplicantStatusBadge status={applicant.status} />}
            {isSample && <Badge tone="blue">Sample data</Badge>}
            <span className="text-sm text-muted">· {formatDuration(interview.duration_secs)}</span>
          </div>
        </div>
        <div className="flex items-start gap-2">
          {interview.conversation_id && !isSample && <SyncButton interviewId={interview.id} auto={pending} />}
          <DeleteButton
            endpoint={`/api/interviews/${interview.id}`}
            redirectTo={applicant ? `/applicants/${applicant.id}` : "/interviews"}
            label="Delete interview"
            confirmText="This removes the interview record from this app. The ElevenLabs conversation is not deleted."
          />
        </div>
      </div>

      {pending && (
        <div className="flex items-center gap-3 rounded-2xl bg-sky-50 p-4 text-sm text-sky-900 ring-1 ring-inset ring-sky-200">
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
          <p>
            {interview.status === "processing"
              ? "The call has ended. ElevenLabs is analysing it, and this page will update on its own."
              : "The call is in progress or still being set up. Results appear here when it ends."}
          </p>
        </div>
      )}
      {interview.status === "failed" && (
        <div className="flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-inset ring-red-200" role="alert">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          <p>{interview.error ?? "This interview did not complete."}</p>
        </div>
      )}

      {/* Verdict */}
      {(interview.recommendation || interview.technical_score !== null || text("hr_summary") || interview.summary) && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="bg-wine-gradient rounded-2xl p-6 text-white lg:col-span-1">
            <p className="eyebrow text-coral-300">Recommendation</p>
            <div className="mt-3">
              {interview.recommendation ? (
                <RecommendationBadge value={interview.recommendation} />
              ) : (
                <span className="text-sm text-wine-200">No recommendation (the technical round didn&apos;t finish)</span>
              )}
            </div>
            <div className="mt-6 space-y-4 rounded-xl bg-white p-4">
              <ScoreMeter label="Technical" value={interview.technical_score} />
              <ScoreMeter label="Communication" value={interview.communication_score} />
            </div>
            {applicant && interview.call_outcome === "completed" && (
              <div className="mt-6">
                <p className="eyebrow mb-2 text-wine-200">Your decision</p>
                <DecisionButtons id={applicant.id} status={applicant.status} />
              </div>
            )}
          </div>

          <Card className="lg:col-span-2">
            <CardHeader eyebrow="For HR" title="Summary" />
            <div className="space-y-4 px-5 pb-5 pt-3 text-sm leading-relaxed text-wine-800">
              <p>{text("hr_summary") ?? interview.summary ?? "—"}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Callout tone="green" title="Strengths" body={text("strengths")} />
                <Callout tone="amber" title="Concerns" body={text("concerns")} />
              </div>
            </div>
          </Card>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {text("questions_asked") && (
            <Card>
              <CardHeader eyebrow="Technical round" title="Questions & answers" />
              <p className="whitespace-pre-line px-5 pb-5 pt-3 text-sm leading-relaxed text-wine-800">{text("questions_asked")}</p>
            </Card>
          )}

          {interview.conversation_id && !isSample && interview.has_audio && (
            <Card className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow text-coral-600">Recording</p>
                  <p className="mt-1 text-sm text-muted">Streams from ElevenLabs.</p>
                </div>
                <a href={`/api/interviews/${interview.id}/audio?download=1`} className={buttonClass("secondary", "sm")}>
                  <Download className="size-3.5" aria-hidden />
                  Download
                </a>
              </div>
              <audio controls preload="none" className="mt-4 w-full" src={`/api/interviews/${interview.id}/audio`}>
                Your browser can&apos;t play audio.
              </audio>
            </Card>
          )}

          <Transcript interview={interview} />
        </div>

        <Card className="h-fit lg:col-span-2">
          <CardHeader eyebrow="Post-call data" title="Captured details" />
          <dl className="mt-3 divide-y divide-cream-200">
            {CAPTURED.map(({ key, onFile }) => {
              const captured = d[key];
              const before = onFile && applicant ? applicant[onFile] : undefined;
              const changed = onFile && before !== null && before !== undefined && captured !== undefined && String(before) !== String(captured);
              return (
                <div key={key} className="px-5 py-3">
                  <dt className="text-xs text-muted">{DATA_FIELD_LABELS[key] ?? key}</dt>
                  <dd className="mt-0.5 flex flex-wrap items-center gap-2 text-sm font-medium text-wine-900">
                    {formatValue(captured)}
                    {changed && (
                      <Badge tone="amber" dot={false}>
                        was {String(before)}
                      </Badge>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </Card>
      </div>
    </div>
  );
}

function Callout({ tone, title, body }: { tone: "green" | "amber"; title: string; body: string | null }) {
  return (
    <div className={clsx("rounded-xl p-3.5 ring-1 ring-inset", tone === "green" ? "bg-emerald-50 ring-emerald-200" : "bg-amber-50 ring-amber-200")}>
      <p className={clsx("eyebrow", tone === "green" ? "text-emerald-700" : "text-amber-800")}>{title}</p>
      <p className="mt-1.5 text-sm text-wine-900">{body ?? "—"}</p>
    </div>
  );
}

function Transcript({ interview }: { interview: Interview }) {
  return (
    <Card>
      <CardHeader eyebrow="Conversation" title={`Transcript (${interview.transcript.length} turns)`} />
      {interview.transcript.length === 0 ? (
        <p className="px-5 pb-5 pt-3 text-sm text-muted">The transcript appears once the call has been processed.</p>
      ) : (
        <ol className="max-h-[36rem] space-y-3 overflow-y-auto px-5 pb-5 pt-4">
          {interview.transcript.map((turn, idx) => (
            <li key={idx} className={clsx("flex gap-2", turn.role === "user" ? "flex-row-reverse" : "")}>
              <div className={clsx("max-w-[85%]", turn.role === "user" ? "text-right" : "")}>
                <p className="mb-1 text-[11px] text-muted">
                  {turn.role === "agent" ? "Aria" : "Applicant"} · {formatClock(turn.time_in_call_secs)}
                </p>
                <p
                  className={clsx(
                    "inline-block rounded-2xl px-3.5 py-2 text-left text-sm leading-relaxed",
                    turn.role === "user" ? "rounded-tr-md bg-wine-800 text-white" : "rounded-tl-md bg-cream-100 text-ink",
                  )}
                >
                  {turn.message}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
