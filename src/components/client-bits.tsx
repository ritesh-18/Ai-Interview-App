"use client";

import { Check, Copy, Loader2, RefreshCw, Search, Wand2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Input, Select } from "./ui/form";
import { Button } from "./ui/primitives";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          /* clipboard unavailable */
        }
      }}
    >
      {copied ? <Check className="size-3.5 text-emerald-600" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {copied ? "Copied" : label}
    </Button>
  );
}

/**
 * Pulls fresh results from ElevenLabs. With `auto`, keeps polling while the
 * interview is still running or being analysed.
 */
export function SyncButton({ interviewId, auto = false }: { interviewId: string; auto?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attempts = useRef(0);

  async function sync(silent = false) {
    if (!silent) setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/interviews/${interviewId}/sync`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not refresh");
      router.refresh();
      return json.interview?.status as string | undefined;
    } catch (e) {
      if (!silent) setError((e as Error).message);
    } finally {
      if (!silent) setBusy(false);
    }
  }

  useEffect(() => {
    if (!auto) return;
    let cancelled = false;
    const tick = async () => {
      if (cancelled || attempts.current > 120) return;
      attempts.current++;
      const status = await sync(true);
      if (!cancelled && status !== "completed" && status !== "failed") {
        setTimeout(tick, 5000);
      }
    };
    const first = setTimeout(tick, 3000);
    return () => {
      cancelled = true;
      clearTimeout(first);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, interviewId]);

  return (
    <div className="flex flex-col items-start gap-1.5">
      <Button variant="secondary" size="sm" onClick={() => sync()} disabled={busy}>
        <RefreshCw className={busy ? "size-3.5 animate-spin" : "size-3.5"} aria-hidden />
        Refresh from ElevenLabs
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function ProvisionAgentButton({ hasAgent, hasKey }: { hasAgent: boolean; hasKey: boolean }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ agentId: string; created: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/agent/provision", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not create the agent");
      setResult(json);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button onClick={run} disabled={busy || !hasKey}>
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Wand2 className="size-4" aria-hidden />}
        {hasAgent ? "Push config to my agent" : "Create the agent in ElevenLabs"}
      </Button>
      {!hasKey && <p className="text-xs text-muted">Add ELEVENLABS_API_KEY first.</p>}
      {result && (
        <div className="rounded-xl bg-emerald-50 p-3.5 text-sm text-emerald-900 ring-1 ring-inset ring-emerald-200">
          {result.created ? (
            <>
              <p className="font-medium">Agent created.</p>
              <p className="mt-1">
                Add this to <code className="font-mono">.env.local</code> and restart the server:
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <code className="break-all rounded-lg bg-white px-2.5 py-1.5 font-mono text-xs ring-1 ring-emerald-200">
                  ELEVENLABS_AGENT_ID={result.agentId}
                </code>
                <CopyButton text={`ELEVENLABS_AGENT_ID=${result.agentId}`} />
              </div>
            </>
          ) : (
            <p className="font-medium">Agent {result.agentId} updated with the latest prompt and data fields.</p>
          )}
        </div>
      )}
      {error && (
        <p className="rounded-xl bg-red-50 p-3.5 text-sm text-red-700 ring-1 ring-inset ring-red-200" role="alert">
          {error}
          <span className="mt-1 block text-xs text-red-600">
            You can also set the agent up by hand with the configuration below.
          </span>
        </p>
      )}
    </div>
  );
}

export function FilterBar({
  statuses,
  placeholder = "Search",
}: {
  statuses: { value: string; label: string }[];
  placeholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  function update(next: Record<string, string>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    startTransition(() => router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
  }

  useEffect(() => {
    const current = params.get("q") ?? "";
    if (q === current) return;
    const t = setTimeout(() => update({ q }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-wine-300" aria-hidden />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="pl-10"
          aria-label="Search"
        />
      </div>
      <Select
        value={params.get("status") ?? ""}
        onChange={(e) => update({ status: e.target.value })}
        className="sm:w-48"
        aria-label="Filter by status"
      >
        <option value="">All statuses</option>
        {statuses.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </Select>
      {pending && <Loader2 className="size-4 animate-spin text-muted" aria-label="Loading" />}
    </div>
  );
}
