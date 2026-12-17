import "server-only";

function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export const env = {
  get elevenLabsApiKey() {
    return read("ELEVENLABS_API_KEY");
  },
  get elevenLabsAgentId() {
    return read("ELEVENLABS_AGENT_ID");
  },
  get elevenLabsPhoneNumberId() {
    return read("ELEVENLABS_PHONE_NUMBER_ID");
  },
  get elevenLabsWebhookSecret() {
    return read("ELEVENLABS_WEBHOOK_SECRET");
  },
  get elevenLabsVoiceId() {
    return read("ELEVENLABS_VOICE_ID");
  },
  get supabaseUrl() {
    return read("SUPABASE_URL") ?? read("NEXT_PUBLIC_SUPABASE_URL");
  },
  get supabaseServiceRoleKey() {
    return read("SUPABASE_SECRET_KEY") ?? read("SUPABASE_SERVICE_ROLE_KEY");
  },
  get appUrl() {
    return read("APP_URL");
  },
};

export type IntegrationStatus = {
  supabase: boolean;
  elevenLabsKey: boolean;
  elevenLabsAgent: boolean;
  phoneCalls: boolean;
  webhookSecret: boolean;
  passwordProtected: boolean;
};

export function integrationStatus(): IntegrationStatus {
  return {
    supabase: Boolean(env.supabaseUrl && env.supabaseServiceRoleKey),
    elevenLabsKey: Boolean(env.elevenLabsApiKey),
    elevenLabsAgent: Boolean(env.elevenLabsApiKey && env.elevenLabsAgentId),
    phoneCalls: Boolean(
      env.elevenLabsApiKey && env.elevenLabsAgentId && env.elevenLabsPhoneNumberId,
    ),
    webhookSecret: Boolean(env.elevenLabsWebhookSecret),
    passwordProtected: Boolean(read("ADMIN_PASSWORD")),
  };
}
