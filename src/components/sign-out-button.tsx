"use client";

import clsx from "clsx";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignOutButton({ variant = "sidebar" }: { variant?: "sidebar" | "header" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      className={clsx(
        "inline-flex items-center gap-2 rounded-xl text-sm font-medium transition-colors disabled:opacity-60",
        variant === "sidebar"
          ? "w-full px-3 py-2.5 text-wine-200 hover:bg-white/5 hover:text-white"
          : "px-2.5 py-1.5 text-wine-100 hover:bg-white/10 hover:text-white",
      )}
    >
      <LogOut className="size-[18px]" aria-hidden />
      <span className={variant === "header" ? "sr-only sm:not-sr-only" : undefined}>
        {busy ? "Signing out…" : "Sign out"}
      </span>
    </button>
  );
}
