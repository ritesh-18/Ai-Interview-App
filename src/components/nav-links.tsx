import clsx from "clsx";
import { AudioLines, LayoutDashboard, Settings2, Users } from "lucide-react";
import Link from "next/link";

const NAV = [
  { href: "/", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/applicants", label: "Applicants", short: "Applicants", icon: Users },
  { href: "/interviews", label: "Interviews", short: "Results", icon: AudioLines },
  { href: "/setup", label: "Agent setup", short: "Setup", icon: Settings2 },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarLinks({ pathname }: { pathname: string }) {
  return (
    <>
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-white/10 text-white ring-1 ring-inset ring-white/10"
                : "text-wine-200 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon className={clsx("size-[18px]", active ? "text-coral-300" : "")} aria-hidden />
            {label}
          </Link>
        );
      })}
    </>
  );
}

export function TabLinks({ pathname }: { pathname: string }) {
  return (
    <ul className="grid grid-cols-4">
      {NAV.map(({ href, short, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium",
                active ? "text-coral-600" : "text-muted",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {short}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

