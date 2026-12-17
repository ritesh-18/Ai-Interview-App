"use client";

import { usePathname } from "next/navigation";
import { SidebarLinks, TabLinks } from "./nav-links";

/** The only part of the shell that needs the URL: highlighting the active link. */
export function ActiveNav({ kind }: { kind: "sidebar" | "tabs" }) {
  const pathname = usePathname();
  return kind === "sidebar" ? <SidebarLinks pathname={pathname} /> : <TabLinks pathname={pathname} />;
}
