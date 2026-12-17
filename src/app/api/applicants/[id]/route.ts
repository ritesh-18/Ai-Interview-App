import { NextResponse, type NextRequest } from "next/server";
import { repo } from "@/lib/db";
import { handleError, jsonError, pickSent, readJson } from "@/lib/http";
import { applicantUpdateSchema, firstIssue } from "@/lib/validation";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/applicants/[id]">) {
  const { id } = await ctx.params;
  try {
    const applicant = await repo().getApplicant(id);
    if (!applicant) return jsonError("Applicant not found.", 404);
    return NextResponse.json({ applicant });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/applicants/[id]">) {
  const { id } = await ctx.params;
  const body = await readJson(request);
  if (!body) return jsonError("Send the changes as JSON.");
  const parsed = applicantUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(firstIssue(parsed.error), { status: 422 });
  try {
    const applicant = await repo().updateApplicant(id, pickSent(parsed.data, body));
    if (!applicant) return jsonError("Applicant not found.", 404);
    return NextResponse.json({ applicant });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/applicants/[id]">) {
  const { id } = await ctx.params;
  try {
    await repo().deleteApplicant(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
