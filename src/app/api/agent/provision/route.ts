import { NextResponse } from "next/server";
import { agentPayload } from "@/lib/agent-config";
import { env } from "@/lib/env";
import { createAgent, updateAgent } from "@/lib/elevenlabs";
import { handleError, jsonError } from "@/lib/http";

/**
 * Creates the interviewer agent in ElevenLabs, or updates it when
 * ELEVENLABS_AGENT_ID is already set, from the config in lib/agent-config.ts.
 */
export async function POST() {
  if (!env.elevenLabsApiKey) return jsonError("Set ELEVENLABS_API_KEY first.", 503);
  const body = agentPayload({ voiceId: env.elevenLabsVoiceId });
  try {
    const existing = env.elevenLabsAgentId;
    if (existing) {
      await updateAgent(existing, body);
      return NextResponse.json({ agentId: existing, created: false });
    }
    const { agent_id } = await createAgent(body);
    return NextResponse.json({ agentId: agent_id, created: true }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

/** Shows the exact payload that POST would send. */
export async function GET() {
  return NextResponse.json(agentPayload({ voiceId: env.elevenLabsVoiceId }));
}
