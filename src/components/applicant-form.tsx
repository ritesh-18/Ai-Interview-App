"use client";

import { Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Applicant } from "@/lib/types";
import { Dialog } from "./ui/dialog";
import { Field, Input, Select, Textarea } from "./ui/form";
import { Button } from "./ui/primitives";

const FIELDS = [
  "full_name",
  "phone",
  "email",
  "college",
  "graduation_year",
  "city",
  "notice_period",
  "preferred_language",
  "notes",
] as const;

function ApplicantForm({
  applicant,
  onDone,
  onCancel,
}: {
  applicant?: Applicant;
  onDone: (applicant: Applicant) => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState<{ error: string; field?: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(FIELDS.map((key) => [key, String(form.get(key) ?? "")]));
    try {
      const res = await fetch(applicant ? `/api/applicants/${applicant.id}` : "/api/applicants", {
        method: applicant ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setError({ error: json.error ?? "Could not save.", field: json.field });
        return;
      }
      onDone(json.applicant);
    } catch {
      setError({ error: "Network error. Check your connection and try again." });
    } finally {
      setSaving(false);
    }
  }

  const fieldError = (name: string) => (error?.field === name ? error.error : undefined);

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <p className="text-xs text-muted sm:col-span-2">
        Only fill in what the applicant shared. Aria confirms the details you enter and asks for the
        missing ones; she never reads out empty fields.
      </p>
      <Field label="Full name" htmlFor="full_name" error={fieldError("full_name")} className="sm:col-span-2">
        <Input id="full_name" name="full_name" defaultValue={applicant?.full_name ?? ""} placeholder="Rahul Sharma" autoComplete="off" />
      </Field>
      <Field label="Phone" htmlFor="phone" error={fieldError("phone")} hint="Needed for phone calls. 10-digit numbers get +91.">
        <Input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={applicant?.phone ?? ""} placeholder="98765 43210" aria-invalid={Boolean(fieldError("phone"))} />
      </Field>
      <Field label="Email" htmlFor="email" error={fieldError("email")}>
        <Input id="email" name="email" type="email" defaultValue={applicant?.email ?? ""} placeholder="rahul@example.com" aria-invalid={Boolean(fieldError("email"))} />
      </Field>
      <Field label="College" htmlFor="college" error={fieldError("college")}>
        <Input id="college" name="college" defaultValue={applicant?.college ?? ""} placeholder="IIT Delhi" />
      </Field>
      <Field label="Graduation year" htmlFor="graduation_year" error={fieldError("graduation_year")}>
        <Input id="graduation_year" name="graduation_year" inputMode="numeric" defaultValue={applicant?.graduation_year ?? ""} placeholder="2025" aria-invalid={Boolean(fieldError("graduation_year"))} />
      </Field>
      <Field label="City" htmlFor="city" error={fieldError("city")}>
        <Input id="city" name="city" defaultValue={applicant?.city ?? ""} placeholder="Bengaluru" />
      </Field>
      <Field label="Notice period" htmlFor="notice_period" error={fieldError("notice_period")}>
        <Input id="notice_period" name="notice_period" defaultValue={applicant?.notice_period ?? ""} placeholder="30 days" />
      </Field>
      <Field label="Opening language" htmlFor="preferred_language" hint="Aria switches if the applicant speaks the other language." className="sm:col-span-2">
        <Select id="preferred_language" name="preferred_language" defaultValue={applicant?.preferred_language ?? "english"}>
          <option value="english">English</option>
          <option value="hindi">Hindi</option>
        </Select>
      </Field>
      <Field label="Notes for HR" htmlFor="notes" error={fieldError("notes")} className="sm:col-span-2">
        <Textarea id="notes" name="notes" defaultValue={applicant?.notes ?? ""} placeholder="Referral, source, anything useful" rows={2} />
      </Field>

      {error && !error.field && (
        <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700 sm:col-span-2" role="alert">
          {error.error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:col-span-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : applicant ? "Save changes" : "Add applicant"}
        </Button>
      </div>
    </form>
  );
}

export function AddApplicantButton({ label = "Add applicant" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="size-4" aria-hidden />
        {label}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Add applicant" description="Saved to your applicant list. You can start an interview right after.">
        <ApplicantForm
          onCancel={() => setOpen(false)}
          onDone={(applicant) => {
            setOpen(false);
            router.push(`/applicants/${applicant.id}`);
          }}
        />
      </Dialog>
    </>
  );
}

export function EditApplicantButton({ applicant }: { applicant: Applicant }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Pencil className="size-4" aria-hidden />
        Edit
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Edit applicant">
        <ApplicantForm
          applicant={applicant}
          onCancel={() => setOpen(false)}
          onDone={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      </Dialog>
    </>
  );
}
