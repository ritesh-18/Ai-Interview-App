import type { NextRequest } from "next/server";
import { repo } from "@/lib/db";
import { getConversationAudio } from "@/lib/elevenlabs";
import { handleError, jsonError } from "@/lib/http";

/** Streams the call recording from ElevenLabs so the API key stays on the server. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/interviews/[id]/audio">) {
  const { id } = await ctx.params;
  try {
    const interview = await repo().getInterview(id);
    if (!interview?.conversation_id) return jsonError("Recording not found.", 404);

    const upstream = await getConversationAudio(interview.conversation_id);
    const download = request.nextUrl.searchParams.get("download") === "1";
    const headers = new Headers({
      "content-type": upstream.headers.get("content-type") ?? "audio/mpeg",
      "cache-control": "private, max-age=3600",
    });
    const length = upstream.headers.get("content-length");
    if (length) headers.set("content-length", length);
    if (download) {
      headers.set("content-disposition", `attachment; filename="interview-${interview.id}.mp3"`);
    }
    return new Response(upstream.body, { headers });
  } catch (error) {
    return handleError(error);
  }
}
