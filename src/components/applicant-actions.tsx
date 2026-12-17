"use client";

import { Check, RotateCcw, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ApplicantStatus } from "@/lib/types";
import { Dialog } from "./ui/dialog";
import { Button } from "./ui/primitives";

async function patchStatus(id: string, status: ApplicantStatus) {
  const res = await fetch(`/api/applicants/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error((await res.json()).error ?? "Could not update");
}

/** HR's own decision after reviewing the interview. */
export function DecisionButtons({ id, status }: { id: string; status: ApplicantStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState<ApplicantStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function set(next: ApplicantStatus) {
    setBusy(next);
    setError(null);
    try {
      await patchStatus(id, next);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const decided = status === "shortlisted" || status === "rejected";
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {decided ? (
          <Button variant="secondary" size="sm" onClick={() => set("screened")} disabled={busy !== null}>
            <RotateCcw className="size-3.5" aria-hidden />
            Undo decision
          </Button>
        ) : (
          <>
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => set("shortlisted")} disabled={busy !== null}>
              <Check className="size-3.5" aria-hidden />
              {busy === "shortlisted" ? "Saving…" : "Shortlist for round 2"}
            </Button>
            <Button variant="danger" size="sm" onClick={() => set("rejected")} disabled={busy !== null}>
              <X className="size-3.5" aria-hidden />
              {busy === "rejected" ? "Saving…" : "Reject"}
            </Button>
          </>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function DeleteButton({
  endpoint,
  redirectTo,
  label,
  confirmText,
}: {
  endpoint: string;
  redirectTo: string;
  label: string;
  confirmText: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Could not delete");
      setOpen(false);
      router.push(redirectTo);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)} aria-label={label} title={label}>
        <Trash2 className="size-4" aria-hidden />
        <span className="sm:sr-only">{label}</span>
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={label} description={confirmText}>
        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button className="bg-red-600 hover:bg-red-700" onClick={remove} disabled={busy}>
            {busy ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </Dialog>
    </>
  );
}

export function SeedButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        variant="secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const res = await fetch("/api/demo-data", { method: "POST" });
            if (!res.ok) throw new Error((await res.json()).error ?? "Could not add sample data");
            router.refresh();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Adding…" : "Add sample applicants"}
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
