import { AppShell } from "@/components/app-shell";
import { authEnabled } from "@/lib/auth";

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return <AppShell showSignOut={authEnabled()}>{children}</AppShell>;
}
