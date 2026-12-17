import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "../env";
import type { Applicant, Interview, InterviewWithApplicant } from "../types";
import { INTERVIEW_DEFAULTS, type Repo } from "./repo";

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (!client) {
    client = createClient(env.supabaseUrl!, env.supabaseServiceRoleKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

function fail(action: string, error: { message: string; hint?: string | null }): never {
  const hint = /relation .* does not exist|schema cache/i.test(error.message)
    ? " Run supabase/schema.sql in the Supabase SQL editor first."
    : "";
  throw new Error(`Supabase: could not ${action}. ${error.message}${hint}`);
}

/** Strip characters that would break PostgREST's `or()` filter syntax. */
function safeSearch(q: string) {
  return q.replace(/[,()*%\\]/g, " ").trim();
}

const APPLICANT_JOIN = "applicant:applicants(id, full_name, phone, college, status)";

export const supabaseRepo: Repo = {
  kind: "supabase",

  async listApplicants(filter = {}) {
    let query = db().from("applicants").select("*").order("created_at", { ascending: false });
    if (filter.status) query = query.eq("status", filter.status);
    const q = filter.q ? safeSearch(filter.q) : "";
    if (q) {
      const like = `%${q}%`;
      query = query.or(
        ["full_name", "phone", "email", "college", "city"].map((c) => `${c}.ilike.${like}`).join(","),
      );
    }
    const { data, error } = await query;
    if (error) fail("list applicants", error);
    return data as Applicant[];
  },

  async getApplicant(id) {
    const { data, error } = await db().from("applicants").select("*").eq("id", id).maybeSingle();
    if (error) fail("load the applicant", error);
    return data as Applicant | null;
  },

  async createApplicant(input) {
    const { data, error } = await db().from("applicants").insert(input).select("*").single();
    if (error) fail("create the applicant", error);
    return data as Applicant;
  },

  async updateApplicant(id, input) {
    const { data, error } = await db()
      .from("applicants")
      .update(input)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) fail("update the applicant", error);
    return data as Applicant | null;
  },

  async deleteApplicant(id) {
    const { error } = await db().from("applicants").delete().eq("id", id);
    if (error) fail("delete the applicant", error);
  },

  async listInterviews(filter = {}) {
    let query = db()
      .from("interviews")
      .select(`*, ${APPLICANT_JOIN}`)
      .order("created_at", { ascending: false });
    if (filter.applicantId) query = query.eq("applicant_id", filter.applicantId);
    if (filter.limit) query = query.limit(filter.limit);
    const { data, error } = await query;
    if (error) fail("list interviews", error);
    return data as unknown as InterviewWithApplicant[];
  },

  async getInterview(id) {
    const { data, error } = await db().from("interviews").select("*").eq("id", id).maybeSingle();
    if (error) fail("load the interview", error);
    return data as Interview | null;
  },

  async getInterviewByConversationId(conversationId) {
    const { data, error } = await db()
      .from("interviews")
      .select("*")
      .eq("conversation_id", conversationId)
      .maybeSingle();
    if (error) fail("load the interview", error);
    return data as Interview | null;
  },

  async createInterview({ applicant_id, channel }) {
    const { data, error } = await db()
      .from("interviews")
      .insert({ ...INTERVIEW_DEFAULTS, applicant_id, channel })
      .select("*")
      .single();
    if (error) fail("create the interview", error);
    return data as Interview;
  },

  async updateInterview(id, update) {
    const { data, error } = await db()
      .from("interviews")
      .update(update)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) fail("update the interview", error);
    return data as Interview | null;
  },

  async deleteInterview(id) {
    const { error } = await db().from("interviews").delete().eq("id", id);
    if (error) fail("delete the interview", error);
  },
};
