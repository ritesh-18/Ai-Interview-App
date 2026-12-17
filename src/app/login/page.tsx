import type { Metadata } from "next";
import { AudioLines, CheckCircle2, ShieldCheck } from "lucide-react";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

const POINTS = [
  "Aria confirms details and asks for what's missing",
  "3–5 technical questions with real follow-ups",
  "Scores, notice period and a recommendation for every call",
];

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="bg-wine-gradient relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col">
        <Brand />
        <div className="my-auto max-w-md">
          <p className="eyebrow text-coral-300">SDE hiring · first-round screening</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight">
            Every applicant interviewed.
            <span className="block text-wine-300">Only the best reach round two.</span>
          </h1>
          <ul className="mt-8 space-y-3">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm text-wine-100">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-coral-300" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-inset ring-white/10">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coral-500/20 text-coral-300">
            <AudioLines className="size-5" aria-hidden />
          </span>
          <p className="text-sm text-wine-100">English, Hindi and Hinglish: Aria follows whichever language the applicant speaks.</p>
        </div>
        {/* Decorative glow */}
        <div className="pointer-events-none absolute -right-32 top-1/3 size-96 rounded-full bg-coral-500/20 blur-3xl" aria-hidden />
      </aside>

      {/* Form */}
      <main className="flex flex-col">
        <div className="bg-wine-gradient px-6 py-5 lg:hidden">
          <Brand />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-12 sm:px-10">
          <div className="w-full max-w-sm">
            <span className="grid size-12 place-items-center rounded-2xl bg-coral-50 text-coral-600 ring-1 ring-inset ring-coral-100">
              <ShieldCheck className="size-6" aria-hidden />
            </span>
            <h2 className="mt-6 text-2xl font-semibold tracking-tight text-wine-900">Sign in to HireRight</h2>
            <p className="mt-1.5 text-sm text-muted">The HR dashboard for AI screening interviews.</p>
            <div className="mt-8">
              <Suspense fallback={<div className="skeleton h-64" />}>
                <LoginForm />
              </Suspense>
            </div>
            <p className="mt-8 text-center text-xs text-muted">
              Access is limited to the HireRight Tech HR team.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-coral-500 text-sm font-bold text-white shadow-lg shadow-coral-900/30">
        HR
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold text-white">HireRight Tech</span>
        <span className="block text-[11px] text-wine-200">AI Interviewer</span>
      </span>
    </div>
  );
}
