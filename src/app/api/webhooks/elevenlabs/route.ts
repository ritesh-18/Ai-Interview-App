import { NextResponse, type NextRequest } from "next/server";
import { repo } from "@/lib/db";
import { env } from "@/lib/env";
import { verifyWebhookSignature, type ElevenLabsConversation } from "@/lib/elevenlabs";
import { applyConversation } from "@/lib/interview-sync";
import type { Interview } from "@/lib/types";

type WebhookEvent =
  | { type: "post_call_transcription"; event_timestamp: number; data: ElevenLabsConversation }
  | {
      type: "call_initiation_failure";
      event_timestamp: number;
      data: {
        conversation_id: string;
        failure_reason?: "busy" | "no-answer" | "unknown";
        conversation_initiation_client_data?: { dynamic_variables?: Record<string, unknown> };
      };
    }
  | { type: string; event_timestamp: number; data: Record<string, unknown> };

/**
 * ElevenLabs post-call webhook. Configure it in ElevenLabs → Agents → Settings
 * → Post-call webhook, pointing at https://<your-domain>/api/webhooks/elevenlabs.
 */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  const secret = env.elevenLabsWebhookSecret;
  if (secret && !verifyWebhookSignature(raw, request.headers.get("elevenlabs-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: WebhookEvent;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    if (event.type === "post_call_transcription") {
      const data = event.data as ElevenLabsConversation;
      const interview = await findInterview(
        data.conversation_id,
        data.conversation_initiation_client_data?.dynamic_variables,
      );
      if (interview) await applyConversation(interview, data);
      return NextResponse.json({ ok: true, matched: Boolean(interview) });
    }

    if (event.type === "call_initiation_failure") {
      const data = event.data as Extract<WebhookEvent, { type: "call_initiation_failure" }>["data"];
      const interview = await findInterview(
        data.conversation_id,
        data.conversation_initiation_client_data?.dynamic_variables,
      );
      if (interview) {
        const reason = data.failure_reason ?? "unknown";
        await repo().updateInterview(interview.id, {
          status: "failed",
          call_outcome: reason === "busy" ? "busy_callback" : "no_answer",
          error: reason === "busy" ? "The line was busy." : reason === "no-answer" ? "No answer." : "The call could not be placed.",
        });
        const applicant = await repo().getApplicant(interview.applicant_id);
        if (applicant && applicant.status !== "shortlisted" && applicant.status !== "rejected") {
          await repo().updateApplicant(applicant.id, {
            status: reason === "busy" ? "callback" : "unreachable",
          });
        }
      }
      return NextResponse.json({ ok: true, matched: Boolean(interview) });
    }

    // Other events (e.g. post_call_audio) are acknowledged and ignored.
    return NextResponse.json({ ok: true, ignored: event.type });
  } catch (error) {
    console.error("ElevenLabs webhook failed", error);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

async function findInterview(
  conversationId: string | undefined,
  variables: Record<string, unknown> | undefined,
): Promise<Interview | null> {
  const db = repo();
  if (conversationId) {
    const byConversation = await db.getInterviewByConversationId(conversationId);
    if (byConversation) return byConversation;
  }
  const interviewId = typeof variables?.interview_id === "string" ? variables.interview_id : null;
  if (!interviewId) return null;
  const interview = await db.getInterview(interviewId);
  if (interview && conversationId && !interview.conversation_id) {
    return db.updateInterview(interview.id, { conversation_id: conversationId });
  }
  return interview;
}
