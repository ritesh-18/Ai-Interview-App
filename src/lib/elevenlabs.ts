import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

const API = "https://api.elevenlabs.io";

export class ElevenLabsError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function apiKey() {
  const key = env.elevenLabsApiKey;
  if (!key) throw new ElevenLabsError("ELEVENLABS_API_KEY is not set.", 503);
  return key;
}

export function agentId() {
  const id = env.elevenLabsAgentId;
  if (!id) throw new ElevenLabsError("ELEVENLABS_AGENT_ID is not set.", 503);
  return id;
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      "xi-api-key": apiKey(),
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let detail = text;
    try {
      const parsed = JSON.parse(text);
      detail =
        typeof parsed.detail === "string"
          ? parsed.detail
          : parsed.detail?.message ?? JSON.stringify(parsed.detail ?? parsed);
    } catch {
      /* keep raw text */
    }
    throw new ElevenLabsError(`ElevenLabs ${res.status}: ${detail || res.statusText}`, res.status);
  }
  return res;
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  return (await call(path, init)).json() as Promise<T>;
}

/** Credentials for a browser session. WebRTC token first, signed WebSocket URL as a fallback. */
export async function getSessionCredentials(): Promise<
  | { conversationToken: string; conversationId?: string }
  | { signedUrl: string; conversationId?: string }
> {
  const id = encodeURIComponent(agentId());
  try {
    const { token, conversation_id } = await json<{ token: string; conversation_id?: string }>(
      `/v1/convai/conversation/token?agent_id=${id}`,
    );
    return { conversationToken: token, conversationId: conversation_id };
  } catch (error) {
    if (error instanceof ElevenLabsError && (error.status === 401 || error.status === 404)) {
      throw error;
    }
    const { signed_url } = await json<{ signed_url: string }>(
      `/v1/convai/conversation/get-signed-url?agent_id=${id}`,
    );
    return { signedUrl: signed_url };
  }
}

export async function startOutboundCall(input: {
  toNumber: string;
  dynamicVariables: Record<string, string>;
}) {
  const phoneNumberId = env.elevenLabsPhoneNumberId;
  if (!phoneNumberId) {
    throw new ElevenLabsError(
      "ELEVENLABS_PHONE_NUMBER_ID is not set. Import a phone number in ElevenLabs first.",
      503,
    );
  }
  const result = await json<{
    success: boolean;
    message: string;
    conversation_id: string | null;
    callSid: string | null;
  }>("/v1/convai/twilio/outbound-call", {
    method: "POST",
    body: JSON.stringify({
      agent_id: agentId(),
      agent_phone_number_id: phoneNumberId,
      to_number: input.toNumber,
      conversation_initiation_client_data: { dynamic_variables: input.dynamicVariables },
    }),
  });
  if (!result.success) throw new ElevenLabsError(result.message || "Outbound call failed.", 502);
  return result;
}

export type ElevenLabsConversation = {
  agent_id: string;
  conversation_id: string;
  status: "initiated" | "in-progress" | "processing" | "done" | "failed";
  transcript: {
    role: "user" | "agent";
    message: string | null;
    time_in_call_secs: number;
  }[];
  metadata: {
    start_time_unix_secs?: number;
    call_duration_secs?: number;
    termination_reason?: string;
    error?: unknown;
  };
  analysis: {
    call_successful?: "success" | "failure" | "unknown";
    transcript_summary?: string;
    data_collection_results?: Record<
      string,
      { data_collection_id?: string; value: unknown; rationale?: string }
    >;
  } | null;
  conversation_initiation_client_data?: {
    dynamic_variables?: Record<string, unknown>;
  } | null;
  has_audio?: boolean;
};

export function getConversation(conversationId: string) {
  return json<ElevenLabsConversation>(
    `/v1/convai/conversations/${encodeURIComponent(conversationId)}`,
  );
}

export function getConversationAudio(conversationId: string) {
  return call(`/v1/convai/conversations/${encodeURIComponent(conversationId)}/audio`);
}

export function createAgent(body: unknown) {
  return json<{ agent_id: string }>("/v1/convai/agents/create", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updateAgent(id: string, body: unknown) {
  return json<{ agent_id: string }>(`/v1/convai/agents/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

/**
 * Verifies the `ElevenLabs-Signature` header (`t=<unix>,v0=<hex hmac>`), where
 * the HMAC-SHA256 is computed over `${t}.${rawBody}` with the webhook secret.
 */
export function verifyWebhookSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  toleranceSecs = 30 * 60,
): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const [k, ...v] = part.trim().split("=");
      return [k, v.join("=")];
    }),
  );
  const timestamp = Number(parts.t);
  const signature = parts.v0;
  if (!timestamp || !signature) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > toleranceSecs) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
