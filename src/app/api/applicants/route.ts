import { NextResponse, type NextRequest } from "next/server";
import { repo } from "@/lib/db";
import { handleError, jsonError, readJson } from "@/lib/http";
import { APPLICANT_STATUSES, type ApplicantStatus } from "@/lib/types";
import { applicantCreateSchema, firstIssue } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q") ?? undefined;
    const status = request.nextUrl.searchParams.get("status");
    const applicants = await repo().listApplicants({
      q,
      status: APPLICANT_STATUSES.includes(status as ApplicantStatus)
        ? (status as ApplicantStatus)
        : undefined,
    });
    return NextResponse.json({ applicants });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (!body) return jsonError("Send the applicant as JSON.");
  const parsed = applicantCreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(firstIssue(parsed.error), { status: 422 });
  try {
    const applicant = await repo().createApplicant(parsed.data);
    return NextResponse.json({ applicant }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
