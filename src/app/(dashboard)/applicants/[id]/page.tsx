import { connection } from "next/server";
import { ArrowLeft, ChevronRight, Globe2, Mail, MessageSquareQuote, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DecisionButtons, DeleteButton } from "@/components/applicant-actions";
import { EditApplicantButton } from "@/components/applicant-form";
import { InterviewLauncher } from "@/components/interview-launcher";
import { ApplicantStatusBadge, InterviewStatusBadge, OutcomeBadge, RecommendationBadge } from "@/components/status-badges";
import { Avatar, Badge, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/primitives";
import { buildDynamicVariables } from "@/lib/agent-config";
import { repo } from "@/lib/db";
import { integrationStatus } from "@/lib/env";
import { displayName, formatDate, formatDuration, initials } from "@/lib/format";

export default function ApplicantPage(props: PageProps<"/applicants/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/applicants" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-wine-800">
        <ArrowLeft className="size-4" aria-hidden /> Applicants
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <ApplicantDetail params={props.params} />
      </Suspense>
    </div>
  );
}

async function ApplicantDetail({ params }: { params: PageProps<"/applicants/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const db = repo();
  const [applicant, interviews] = await Promise.all([db.getApplicant(id), db.listInterviews({ applicantId: id })]);
  if (!applicant) notFound();

  const status = integrationStatus();
  const vars = buildDynamicVariables(applicant, "preview");
  const hasCompleted = interviews.some((i) => i.status === "completed" && i.call_outcome === "completed");

  const details: { label: string; value: string | number | null }[] = [
    { label: "Full name", value: applicant.full_name },
    { label: "College", value: applicant.college },
    { label: "Graduation year", value: applicant.graduation_year },
    { label: "City", value: applicant.city },
    { label: "Notice period", value: applicant.notice_period },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={initials(applicant.full_name)} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-wine-900">{displayName(applicant.full_name)}</h1>
              <ApplicantStatusBadge status={applicant.status} />
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="size-3.5" aria-hidden />
                {applicant.phone ?? "No phone"}
              </span>
              {applicant.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="size-3.5" aria-hidden />
                  {applicant.email}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="size-3.5" aria-hidden />
                Opens in {applicant.preferred_language === "hindi" ? "Hindi" : "English"}
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <EditApplicantButton applicant={applicant} />
          <DeleteButton
            endpoint={`/api/applicants/${applicant.id}`}
            redirectTo="/applicants"
            label="Delete applicant"
            confirmText="This deletes the applicant and all of their interviews. It can't be undone."
          />
        </div>
      </div>

      {/* Start interview */}
      <div className="bg-wine-gradient overflow-hidden rounded-3xl p-6 text-white sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow text-coral-300">First-round interview</p>
            <h2 className="mt-2 text-xl font-semibold sm:text-2xl">Let Aria run the screening call</h2>
            <p className="mt-2 text-sm leading-relaxed text-wine-100">
              Confirm details → fill gaps → 3–5 technical questions with follow-ups → polite close. Test it in the
              browser, or ring the applicant&apos;s phone.
            </p>
            {!status.elevenLabsAgent && (
              <p className="mt-3 text-sm text-coral-200">
                Connect ElevenLabs on the{" "}
                <Link href="/setup" className="underline underline-offset-4">
                  Setup page
                </Link>{" "}
                to enable interviews.
              </p>
            )}
          </div>
          <div>
            <InterviewLauncher
              applicantId={applicant.id}
              applicantName={displayName(applicant.full_name)}
              phone={applicant.phone}
              webReady={status.elevenLabsAgent}
              phoneReady={status.phoneCalls}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader eyebrow="Metadata" title="What Aria knows before the call" />
            <dl className="mt-3 divide-y divide-cream-200">
              {details.map((d) => (
                <div key={d.label} className="flex items-center justify-between gap-4 px-5 py-3">
                  <dt className="text-sm text-muted">{d.label}</dt>
                  <dd className="flex items-center gap-2 text-right text-sm">
                    {d.value ? (
                      <>
                        <span className="font-medium text-wine-900">{d.value}</span>
                        <Badge tone="green" dot={false}>
                          Confirm
                        </Badge>
                      </>
                    ) : (
                      <Badge tone="coral" dot={false}>
                        Aria will ask
                      </Badge>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            {applicant.notes && (
              <div className="border-t border-cream-200 px-5 py-4">
                <p className="eyebrow text-muted">HR notes</p>
                <p className="mt-1.5 whitespace-pre-line text-sm text-wine-800">{applicant.notes}</p>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader eyebrow="Preview" title="How the call opens" />
            <div className="flex gap-3 px-5 pb-5 pt-3">
              <MessageSquareQuote className="mt-0.5 size-5 shrink-0 text-coral-500" aria-hidden />
              <p className="text-sm leading-relaxed text-wine-800">“{vars.opening_line}”</p>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          {hasCompleted && (
            <Card className="p-5">
              <p className="eyebrow text-coral-600">HR decision</p>
              <p className="mt-1 text-sm text-muted">Read the interview, then decide on round two.</p>
              <div className="mt-4">
                <DecisionButtons id={applicant.id} status={applicant.status} />
              </div>
            </Card>
          )}

          <Card>
            <CardHeader eyebrow="History" title={`Interviews (${interviews.length})`} />
            {interviews.length === 0 ? (
              <EmptyState title="No interviews yet" description="Start one above. Results appear here." />
            ) : (
              <ul className="mt-3 divide-y divide-cream-200">
                {interviews.map((i) => (
                  <li key={i.id}>
                    <Link href={`/interviews/${i.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-cream-50">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-sm font-medium text-wine-900">
                          {formatDate(i.started_at ?? i.created_at)}
                          <span className="font-normal text-muted">
                            {" "}
                            · {i.channel === "phone" ? "Phone" : "Browser"} · {formatDuration(i.duration_secs)}
                          </span>
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {i.call_outcome ? <OutcomeBadge outcome={i.call_outcome} /> : <InterviewStatusBadge status={i.status} />}
                          {i.recommendation && <RecommendationBadge value={i.recommendation} />}
                        </div>
                      </div>
                      <ChevronRight className="size-4 text-wine-300" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-16 w-72" />
      <Skeleton className="h-44 rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}
