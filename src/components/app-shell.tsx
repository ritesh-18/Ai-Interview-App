import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ActiveNav } from "./active-nav";
import { SidebarLinks, TabLinks } from "./nav-links";
import { SignOutButton } from "./sign-out-button";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="HireRight Interviewer home">
      <span className="grid size-9 place-items-center rounded-xl bg-coral-500 text-sm font-bold text-white shadow-lg shadow-coral-900/30">
        HR
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-[15px] font-semibold text-white">HireRight Tech</span>
          <span className="block text-[11px] text-wine-200">AI Interviewer</span>
        </span>
      )}
    </Link>
  );
}

export function AppShell({ children, showSignOut = false }: { children: ReactNode; showSignOut?: boolean }) {
  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="bg-wine-gradient fixed inset-y-0 left-0 z-30 hidden w-64 flex-col px-4 py-6 lg:flex">
        <div className="px-2">
          <Logo />
        </div>
        <p className="eyebrow mt-8 px-3 text-wine-300">SDE hiring</p>
        <nav className="mt-3 flex flex-col gap-1" aria-label="Main">
          <Suspense fallback={<SidebarLinks pathname="" />}>
            <ActiveNav kind="sidebar" />
          </Suspense>
        </nav>
        <div className="mt-auto rounded-2xl bg-white/5 p-4 ring-1 ring-inset ring-white/10">
          <p className="eyebrow text-coral-300">First-round screening</p>
          <p className="mt-2 text-sm leading-relaxed text-wine-100">
            Aria calls each applicant, confirms details, runs a short technical round and reports back.
          </p>
        </div>
        {showSignOut && (
          <div className="mt-3">
            <SignOutButton />
          </div>
        )}
      </aside>

      {/* Mobile top bar */}
      <header className="bg-wine-gradient sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden">
        <Logo />
        {showSignOut && <SignOutButton variant="header" />}
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
        {children}
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-cream-300 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <Suspense fallback={<TabLinks pathname="" />}>
          <ActiveNav kind="tabs" />
        </Suspense>
      </nav>
    </div>
  );
}
