import { connection } from "next/server";
import { ArrowRight, Database, PlugZap } from "lucide-react";
import Link from "next/link";
import { integrationStatus } from "@/lib/env";

/** Shown until Supabase and the ElevenLabs agent are connected. */
export async function SetupBanner() {
  await connection();
  const status = integrationStatus();
  if (status.supabase && status.elevenLabsAgent) return null;

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-inset ring-amber-200 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
          {status.supabase ? <PlugZap className="size-5" aria-hidden /> : <Database className="size-5" aria-hidden />}
        </span>
        <div className="text-sm">
          <p className="font-medium text-amber-950">
            {!status.elevenLabsAgent && !status.supabase
              ? "ElevenLabs and Supabase aren't connected yet"
              : !status.elevenLabsAgent
                ? "ElevenLabs isn't connected yet"
                : "Supabase isn't connected yet"}
          </p>
          <p className="mt-0.5 text-amber-800">
            {!status.supabase && "Data is being saved to a local file for now. "}
            {!status.elevenLabsAgent && "Interviews can't start until the agent is set up."}
          </p>
        </div>
      </div>
      <Link
        href="/setup"
        className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-amber-900 hover:underline sm:self-auto"
      >
        Open setup <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
