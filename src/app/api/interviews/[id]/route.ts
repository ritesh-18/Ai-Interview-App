import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { repo } from "@/lib/db";
import { handleError, jsonError, readJson } from "@/lib/http";
import { firstIssue } from "@/lib/validation";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/interviews/[id]">) {
  const { id } = await ctx.params;
  try {
    const interview = await repo().getInterview(id);
    if (!interview) return jsonError("Interview not found.", 404);
    return NextResponse.json({ interview });
  } catch (error) {
    return handleError(error);
  }
}

const patchSchema = z.object({
  conversation_id: z.string().min(1).max(200).optional(),
  status: z.enum(["in_progress", "processing", "failed"]).optional(),
  error: z.string().max(500).optional(),
});

/** Used by the browser call to record the conversation id and live status. */
export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/interviews/[id]">) {
  const { id } = await ctx.params;
  const parsed = patchSchema.safeParse((await readJson(request)) ?? {});
  if (!parsed.success) return NextResponse.json(firstIssue(parsed.error), { status: 422 });
  try {
    const db = repo();
    const current = await db.getInterview(id);
    if (!current) return jsonError("Interview not found.", 404);
    // Never move a finished interview backwards.
    if (current.status === "completed") return NextResponse.json({ interview: current });

    const update = { ...parsed.data };
    if (update.status === "in_progress" && !current.started_at) {
      Object.assign(update, { started_at: new Date().toISOString() });
    }
    const interview = await db.updateInterview(id, update);
    return NextResponse.json({ interview });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/interviews/[id]">) {
  const { id } = await ctx.params;
  try {
    await repo().deleteInterview(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
