import type { Metadata } from "next";
import { ChevronRight, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AddApplicantButton } from "@/components/applicant-form";
import { SeedButton } from "@/components/applicant-actions";
import { FilterBar } from "@/components/client-bits";
import { ApplicantStatusBadge } from "@/components/status-badges";
import { Avatar, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/primitives";
import { repo } from "@/lib/db";
import { APPLICANT_STATUS_META, displayName, formatDate, initials } from "@/lib/format";
import { APPLICANT_STATUSES, type ApplicantStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Applicants" };

const STATUS_OPTIONS = APPLICANT_STATUSES.map((value) => ({
  value,
  label: APPLICANT_STATUS_META[value].label,
}));

export default function ApplicantsPage(props: PageProps<"/applicants">) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pipeline"
        title="Applicants"
        description="Everyone who applied for the SDE role. Blank details are fine: Aria asks for them on the call."
        actions={<AddApplicantButton />}
      />
      <Suspense fallback={<Skeleton className="h-10" />}>
        <FilterBar statuses={STATUS_OPTIONS} placeholder="Search name, phone, college or city" />
      </Suspense>
      <Suspense fallback={<ListSkeleton />}>
        <ApplicantList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function ApplicantList({ searchParams }: { searchParams: PageProps<"/applicants">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const statusParam = typeof sp.status === "string" ? sp.status : undefined;
  const status = APPLICANT_STATUSES.includes(statusParam as ApplicantStatus)
    ? (statusParam as ApplicantStatus)
    : undefined;
  const applicants = await repo().listApplicants({ q, status });
  const filtered = Boolean(q || status);

  if (applicants.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Users className="size-6" aria-hidden />}
          title={filtered ? "No applicants match" : "No applicants yet"}
          description={filtered ? "Try another search or status." : "Add an applicant, or load a few made-up ones for test calls."}
          action={filtered ? undefined : <SeedButton />}
        />
      </Card>
    );
  }

  const missing = (a: (typeof applicants)[number]) =>
    [!a.full_name && "name", !a.college && "college", !a.graduation_year && "year", !a.city && "city", !a.notice_period && "notice"].filter(
      Boolean,
    ).length;

  return (
    <>
      {/* Desktop table */}
      <Card className="hidden overflow-hidden md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-cream-200 bg-cream-50">
              {["Applicant", "College", "Grad year", "City", "Status", "Added", ""].map((h) => (
                <th key={h} scope="col" className="eyebrow px-5 py-3 font-normal text-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {applicants.map((a) => (
              <tr key={a.id} className="group relative hover:bg-cream-50">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={initials(a.full_name)} size="sm" />
                    <div className="min-w-0">
                      <Link href={`/applicants/${a.id}`} className="font-medium text-wine-900 after:absolute after:inset-0">
                        {displayName(a.full_name)}
                      </Link>
                      <p className="text-xs text-muted">{a.phone ?? "No phone"}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-wine-800">{a.college ?? <Missing />}</td>
                <td className="px-5 py-3.5 tabular-nums text-wine-800">{a.graduation_year ?? <Missing />}</td>
                <td className="px-5 py-3.5 text-wine-800">{a.city ?? <Missing />}</td>
                <td className="px-5 py-3.5">
                  <ApplicantStatusBadge status={a.status} />
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted">{formatDate(a.created_at)}</td>
                <td className="px-5 py-3.5 text-right">
                  <ChevronRight className="ml-auto size-4 text-wine-300 group-hover:text-coral-500" aria-hidden />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Mobile cards */}
      <ul className="space-y-3 md:hidden">
        {applicants.map((a) => (
          <li key={a.id}>
            <Link href={`/applicants/${a.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-cream-300/80 active:bg-cream-50">
              <Avatar name={initials(a.full_name)} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium text-wine-900">{displayName(a.full_name)}</p>
                  <ApplicantStatusBadge status={a.status} />
                </div>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {[a.college, a.graduation_year, a.city].filter(Boolean).join(" · ") || "No details on file"}
                </p>
                {missing(a) > 0 && (
                  <p className="mt-1 text-[11px] text-coral-600">{missing(a)} detail(s) for Aria to ask</p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">{applicants.length} applicant(s)</p>
    </>
  );
}

function Missing() {
  return <span className="text-xs italic text-wine-300">Missing</span>;
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16 rounded-2xl" />
      ))}
    </div>
  );
}
