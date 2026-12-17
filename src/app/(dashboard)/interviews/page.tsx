import type { Metadata } from "next";
import clsx from "clsx";
import { AudioLines, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { InterviewStatusBadge, OutcomeBadge, RecommendationBadge } from "@/components/status-badges";
import { Avatar, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/primitives";
import { repo } from "@/lib/db";
import { displayName, formatDate, formatDuration, initials } from "@/lib/format";
import type { InterviewWithApplicant } from "@/lib/types";

export const metadata: Metadata = { title: "Interviews" };

const VIEWS = [
  { id: "all", label: "All" },
  { id: "recommended", label: "Recommended" },
  { id: "review", label: "Maybe / No" },
  { id: "followup", label: "Needs follow-up" },
] as const;
type View = (typeof VIEWS)[number]["id"];

function inView(i: InterviewWithApplicant, view: View) {
  switch (view) {
    case "recommended":
      return i.recommendation === "yes" || i.recommendation === "strong_yes";
    case "review":
      return i.recommendation === "maybe" || i.recommendation === "no";
    case "followup":
      return (
        i.status === "failed" ||
        i.call_outcome === "busy_callback" ||
        i.call_outcome === "incomplete" ||
        i.call_outcome === "no_answer"
      );
    default:
      return true;
  }
}

export default function InterviewsPage(props: PageProps<"/interviews">) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Results"
        title="Interviews"
        description="Everything Aria captured, so you can shortlist without listening to the calls."
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <InterviewTable searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function InterviewTable({ searchParams }: { searchParams: PageProps<"/interviews">["searchParams"] }) {
  const sp = await searchParams;
  const view: View = VIEWS.some((v) => v.id === sp.view) ? (sp.view as View) : "all";
  const all = await repo().listInterviews();
  const counts = Object.fromEntries(VIEWS.map((v) => [v.id, all.filter((i) => inView(i, v.id)).length]));
  let rows = all.filter((i) => inView(i, view));
  if (view === "recommended") {
    rows = [...rows].sort((a, b) => (b.technical_score ?? 0) - (a.technical_score ?? 0));
  }

  return (
    <div className="space-y-4">
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" aria-label="Interview views">
        {VIEWS.map((v) => (
          <Link
            key={v.id}
            href={v.id === "all" ? "/interviews" : `/interviews?view=${v.id}`}
            aria-current={view === v.id ? "page" : undefined}
            className={clsx(
              "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
              view === v.id ? "bg-wine-800 text-white" : "bg-white text-wine-700 ring-1 ring-inset ring-cream-300 hover:bg-cream-50",
            )}
          >
            {v.label}
            <span className={clsx("rounded-full px-1.5 text-xs tabular-nums", view === v.id ? "bg-white/15" : "bg-cream-200")}>
              {counts[v.id]}
            </span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<AudioLines className="size-6" aria-hidden />}
            title={view === "all" ? "No interviews yet" : "Nothing in this view"}
            description={view === "all" ? "Open an applicant and start an interview." : "Try another tab."}
          />
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-cream-200 bg-cream-50">
                  {["Applicant", "When", "Outcome", "Technical", "Comms", "Notice", "Recommendation", ""].map((h) => (
                    <th key={h} scope="col" className="eyebrow whitespace-nowrap px-4 py-3 font-normal text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {rows.map((i) => (
                  <tr key={i.id} className="group relative hover:bg-cream-50">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={initials(i.applicant?.full_name)} size="sm" />
                        <div className="min-w-0">
                          <Link href={`/interviews/${i.id}`} className="font-medium text-wine-900 after:absolute after:inset-0">
                            {displayName(i.applicant?.full_name)}
                          </Link>
                          <p className="truncate text-xs text-muted">{i.applicant?.college ?? "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted">
                      {formatDate(i.started_at ?? i.created_at)}
                      <br />
                      {i.channel === "phone" ? "Phone" : "Browser"} · {formatDuration(i.duration_secs)}
                    </td>
                    <td className="px-4 py-3.5">
                      {i.call_outcome ? <OutcomeBadge outcome={i.call_outcome} /> : <InterviewStatusBadge status={i.status} />}
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-wine-900">{i.technical_score ?? "—"}</td>
                    <td className="px-4 py-3.5 tabular-nums text-wine-800">{i.communication_score ?? "—"}</td>
                    <td className="max-w-40 truncate px-4 py-3.5 text-wine-800">
                      {typeof i.data.notice_period === "string" ? i.data.notice_period : "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <RecommendationBadge value={i.recommendation} />
                    </td>
                    <td className="px-4 py-3.5">
                      <ChevronRight className="size-4 text-wine-300 group-hover:text-coral-500" aria-hidden />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <ul className="space-y-3 lg:hidden">
            {rows.map((i) => (
              <li key={i.id}>
                <Link href={`/interviews/${i.id}`} className="block rounded-2xl bg-white p-4 ring-1 ring-cream-300/80 active:bg-cream-50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-wine-900">{displayName(i.applicant?.full_name)}</p>
                      <p className="text-xs text-muted">
                        {formatDate(i.started_at ?? i.created_at)} · {formatDuration(i.duration_secs)}
                      </p>
                    </div>
                    <RecommendationBadge value={i.recommendation} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
                    {i.call_outcome ? <OutcomeBadge outcome={i.call_outcome} /> : <InterviewStatusBadge status={i.status} />}
                    <span>
                      Technical <b className="text-wine-900">{i.technical_score ?? "—"}</b>
                    </span>
                    <span>
                      Comms <b className="text-wine-900">{i.communication_score ?? "—"}</b>
                    </span>
                    {typeof i.data.notice_period === "string" && <span>Notice {i.data.notice_period}</span>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
