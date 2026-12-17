import { connection } from "next/server";
import { ArrowRight, AudioLines, PhoneCall, Sparkles, Star, Users } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AddApplicantButton } from "@/components/applicant-form";
import { SeedButton } from "@/components/applicant-actions";
import { SetupBanner } from "@/components/setup-banner";
import { OutcomeBadge, RecommendationBadge } from "@/components/status-badges";
import { Avatar, Card, CardHeader, EmptyState, PageHeader, Skeleton } from "@/components/ui/primitives";
import { repo } from "@/lib/db";
import { displayName, formatDate, initials } from "@/lib/format";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="SDE hiring · first-round screening"
        title="Screening dashboard"
        description="Aria interviews every applicant by voice, then lists who to move to round two, with the reasons."
        actions={<AddApplicantButton />}
      />
      <Suspense fallback={null}>
        <SetupBanner />
      </Suspense>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}

async function DashboardContent() {
  await connection();
  const db = repo();
  const [applicants, interviews] = await Promise.all([db.listApplicants(), db.listInterviews()]);

  if (applicants.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Users className="size-6" aria-hidden />}
          title="No applicants yet"
          description="Add your first applicant, or load four made-up ones (some with missing details) to try a test call."
          action={
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <AddApplicantButton label="Add applicant" />
              <SeedButton />
            </div>
          }
        />
      </Card>
    );
  }

  const completed = interviews.filter((i) => i.status === "completed" && i.call_outcome === "completed");
  const recommended = completed.filter((i) => i.recommendation === "yes" || i.recommendation === "strong_yes");
  const callbacks = applicants.filter((a) => a.status === "callback" || a.status === "unreachable");
  const top = [...completed]
    .sort((a, b) => (b.technical_score ?? 0) - (a.technical_score ?? 0))
    .filter((i, idx, arr) => arr.findIndex((x) => x.applicant_id === i.applicant_id) === idx)
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat icon={<Users className="size-5" />} label="Applicants" value={applicants.length} href="/applicants" />
        <Stat icon={<AudioLines className="size-5" />} label="Interviews done" value={completed.length} href="/interviews" />
        <Stat icon={<Star className="size-5" />} label="Recommended" value={recommended.length} href="/interviews?view=recommended" highlight />
        <Stat icon={<PhoneCall className="size-5" />} label="To call back" value={callbacks.length} href="/applicants?status=callback" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            eyebrow="Shortlist"
            title="Top candidates"
            action={
              <Link href="/interviews?view=recommended" className="text-sm font-medium text-coral-600 hover:underline">
                View all
              </Link>
            }
          />
          {top.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="size-6" aria-hidden />}
              title="No finished interviews yet"
              description="Open an applicant and start a browser interview to test the agent."
            />
          ) : (
            <ul className="mt-3 divide-y divide-cream-200">
              {top.map((i) => (
                <li key={i.id}>
                  <Link href={`/interviews/${i.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-cream-50">
                    <Avatar name={initials(i.applicant?.full_name)} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-wine-900">{displayName(i.applicant?.full_name)}</p>
                      <p className="truncate text-xs text-muted">
                        {i.applicant?.college ?? "College not on file"}
                        {typeof i.data.notice_period === "string" ? ` · ${i.data.notice_period}` : ""}
                      </p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-sm font-semibold tabular-nums text-wine-900">{i.technical_score ?? "—"}/10</p>
                      <p className="text-[11px] text-muted">technical</p>
                    </div>
                    <RecommendationBadge value={i.recommendation} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader eyebrow="Activity" title="Recent interviews" />
          {interviews.length === 0 ? (
            <EmptyState title="Nothing yet" description="Interviews show up here as soon as a call starts." />
          ) : (
            <ul className="mt-3 divide-y divide-cream-200">
              {interviews.slice(0, 6).map((i) => (
                <li key={i.id}>
                  <Link href={`/interviews/${i.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-cream-50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-wine-900">{displayName(i.applicant?.full_name)}</p>
                      <p className="text-xs text-muted">
                        {formatDate(i.started_at ?? i.created_at)} · {i.channel === "phone" ? "Phone" : "Browser"}
                      </p>
                    </div>
                    {i.call_outcome ? (
                      <OutcomeBadge outcome={i.call_outcome} />
                    ) : (
                      <span className="text-xs capitalize text-muted">{i.status.replace("_", " ")}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-cream-200 px-5 py-3">
            <Link href="/interviews" className="inline-flex items-center gap-1 text-sm font-medium text-coral-600 hover:underline">
              All interviews <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  href,
  highlight,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        highlight
          ? "bg-wine-gradient group rounded-2xl p-4 text-white shadow-sm sm:p-5"
          : "group rounded-2xl bg-white p-4 ring-1 ring-cream-300/80 transition-shadow hover:shadow-md sm:p-5"
      }
    >
      <div className="flex items-center justify-between">
        <span className={highlight ? "text-coral-300" : "text-coral-500"} aria-hidden>
          {icon}
        </span>
        <ArrowRight className={`size-4 opacity-0 transition-opacity group-hover:opacity-100 ${highlight ? "text-white" : "text-muted"}`} aria-hidden />
      </div>
      <p className={`mt-4 text-3xl font-semibold tabular-nums ${highlight ? "" : "text-wine-900"}`}>{value}</p>
      <p className={`mt-0.5 text-sm ${highlight ? "text-wine-100" : "text-muted"}`}>{label}</p>
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Skeleton className="h-80 rounded-2xl lg:col-span-3" />
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
      </div>
    </div>
  );
}
