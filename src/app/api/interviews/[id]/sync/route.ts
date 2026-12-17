import { NextResponse, type NextRequest } from "next/server";
import { repo } from "@/lib/db";
import { ElevenLabsError, getConversation } from "@/lib/elevenlabs";
import { handleError, jsonError } from "@/lib/http";
import { applyConversation } from "@/lib/interview-sync";

/**
 * Pulls the latest transcript and analysis from ElevenLabs. Works without a
 * public webhook URL, which makes it the main path in local development.
 */
export async function POST(_request: NextRequest, ctx: RouteContext<"/api/interviews/[id]/sync">) {
  const { id } = await ctx.params;
  try {
    const interview = await repo().getInterview(id);
    if (!interview) return jsonError("Interview not found.", 404);
    if (!interview.conversation_id) {
      return jsonError("This interview has no ElevenLabs conversation yet.", 409);
    }
    try {
      const conversation = await getConversation(interview.conversation_id);
      const updated = await applyConversation(interview, conversation);
      return NextResponse.json({ interview: updated });
    } catch (error) {
      // A conversation that was never joined does not exist on ElevenLabs.
      if (error instanceof ElevenLabsError && error.status === 404) {
        const updated = await repo().updateInterview(id, {
          status: "failed",
          error: "The call never connected.",
        });
        return NextResponse.json({ interview: updated });
      }
      throw error;
    }
  } catch (error) {
    return handleError(error);
  }
}
