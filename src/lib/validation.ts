import { z } from "zod";
import { APPLICANT_STATUSES, LANGUAGES } from "./types";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

/** Normalises Indian 10-digit numbers to +91; otherwise expects E.164. */
export function normalizePhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-().]/g, "");
  if (/^\d{10}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^0\d{10}$/.test(cleaned)) return `+91${cleaned.slice(1)}`;
  if (/^91\d{10}$/.test(cleaned)) return `+${cleaned}`;
  if (/^\+\d{8,15}$/.test(cleaned)) return cleaned;
  return null;
}

const phone = z
  .string()
  .trim()
  .nullish()
  .transform((v, ctx) => {
    if (!v) return null;
    const normalized = normalizePhone(v);
    if (!normalized) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a valid phone number, e.g. 98765 43210 or +919876543210",
      });
      return z.NEVER;
    }
    return normalized;
  });

const year = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((v, ctx) => {
    if (v === null || v === undefined || v === "") return null;
    const n = typeof v === "number" ? v : Number.parseInt(v, 10);
    if (!Number.isInteger(n) || n < 1980 || n > 2100) {
      ctx.addIssue({ code: "custom", message: "Enter a four-digit year" });
      return z.NEVER;
    }
    return n;
  });

export const applicantCreateSchema = z.object({
  full_name: optionalText(120),
  phone,
  email: z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v ? v : null))
    .pipe(z.email("Enter a valid email").nullable()),
  college: optionalText(160),
  graduation_year: year,
  city: optionalText(80),
  notice_period: optionalText(80),
  preferred_language: z.enum(LANGUAGES).default("english"),
  notes: optionalText(2000),
});

export const applicantUpdateSchema = applicantCreateSchema
  .partial()
  .extend({ status: z.enum(APPLICANT_STATUSES).optional() });

export const interviewCreateSchema = z.object({
  applicant_id: z.string().min(1),
  channel: z.enum(["web", "phone"]),
});

export function firstIssue(error: z.ZodError) {
  const issue = error.issues[0];
  const field = issue?.path.join(".");
  return { error: issue?.message ?? "Invalid input", field: field || undefined };
}
