import { NextResponse, type NextRequest } from "next/server";
import { buildDynamicVariables } from "@/lib/agent-config";
import { repo } from "@/lib/db";
import { getSessionCredentials, startOutboundCall } from "@/lib/elevenlabs";
import { handleError, jsonError, readJson } from "@/lib/http";
import { firstIssue, interviewCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const applicantId = request.nextUrl.searchParams.get("applicant_id") ?? undefined;
    const interviews = await repo().listInterviews({ applicantId });
    return NextResponse.json({ interviews });
  } catch (error) {
    return handleError(error);
  }
}

/**
 * Starts an interview.
 * - channel "web": returns credentials for a browser voice session.
 * - channel "phone": asks ElevenLabs to dial the applicant.
 */
export async function POST(request: NextRequest) {
  const body = await readJson(request);
  const parsed = interviewCreateSchema.safeParse(body ?? {});
  if (!parsed.success) return NextResponse.json(firstIssue(parsed.error), { status: 422 });
  const { applicant_id, channel } = parsed.data;

  const db = repo();
  let interviewId: string | null = null;
  try {
    const applicant = await db.getApplicant(applicant_id);
    if (!applicant) return jsonError("Applicant not found.", 404);
    if (channel === "phone" && !applicant.phone) {
      return jsonError("Add a phone number for this applicant before calling.", 422);
    }

    const interview = await db.createInterview({ applicant_id, channel });
    interviewId = interview.id;
    const dynamicVariables = buildDynamicVariables(applicant, interview.id);

    if (channel === "web") {
      const credentials = await getSessionCredentials();
      const saved = await db.updateInterview(interview.id, {
        conversation_id: credentials.conversationId ?? null,
      });
      await markInterviewing(applicant_id, applicant.status);
      return NextResponse.json(
        { interview: saved ?? interview, dynamicVariables, ...credentials },
        { status: 201 },
      );
    }

    const call = await startOutboundCall({ toNumber: applicant.phone!, dynamicVariables });
    const saved = await db.updateInterview(interview.id, {
      status: "in_progress",
      conversation_id: call.conversation_id,
      call_sid: call.callSid,
      started_at: new Date().toISOString(),
    });
    await markInterviewing(applicant_id, applicant.status);
    return NextResponse.json({ interview: saved ?? interview, message: call.message }, { status: 201 });
  } catch (error) {
    if (interviewId) await db.deleteInterview(interviewId).catch(() => undefined);
    return handleError(error);
  }
}

async function markInterviewing(applicantId: string, current: string) {
  if (current === "shortlisted" || current === "rejected") return;
  await repo().updateApplicant(applicantId, { status: "interviewing" });
}
