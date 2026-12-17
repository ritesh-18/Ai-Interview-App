import "server-only";
import { integrationStatus } from "../env";
import { localRepo } from "./local";
import type { Repo } from "./repo";
import { supabaseRepo } from "./supabase";

export type { ApplicantFilter, InterviewFilter, Repo } from "./repo";

/** Supabase when configured, otherwise a local JSON file (development only). */
export function repo(): Repo {
  if (integrationStatus().supabase) return supabaseRepo;
  if (process.env.VERCEL) {
    throw new Error(
      "Supabase is not configured. Add SUPABASE_URL and SUPABASE_SECRET_KEY in Vercel → Settings → Environment Variables, then redeploy.",
    );
  }
  return localRepo;
}
