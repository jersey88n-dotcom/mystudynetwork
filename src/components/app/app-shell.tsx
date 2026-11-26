import type { ReactNode } from "react";
import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Code2,
  DatabaseBackup,
  FileText,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  Moon,
  PlayCircle,
  Sun,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { BackupDialog } from "@/components/app/backup-dialog";
import { Logo } from "@/components/app/logo";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const NAV = [
  {
    to: "/dashboard",
    label: "Dashboard",
    short: "Home",
    icon: LayoutDashboard,
    activeColor: "text-primary",
    beamColor: "bg-primary",
  },
  {
    to: "/documents",
    label: "Documents",
    short: "Docs",
    icon: FileText,
    activeColor: "text-sec-docs",
    beamColor: "bg-sec-docs",
  },
  {
    to: "/programming",
    label: "Code & DSA",
    short: "Code",
    icon: Code2,
    activeColor: "text-sec-code",
    beamColor: "bg-sec-code",
  },
  {
    to: "/aptitude",
    label: "Aptitude & HR",
    short: "Aptitude",
    icon: MessagesSquare,
    activeColor: "text-sec-apti",
    beamColor: "bg-sec-apti",
  },
  {
    to: "/videos",
    label: "Videos",
    short: "Videos",
    icon: PlayCircle,
    activeColor: "text-sec-video",
    beamColor: "bg-sec-video",
  },
] as const;

export function AppShell({ email, children }: { email: string; children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [backupOpen, setBackupOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b glass-header" data-interactive-ui="true">
        <div className="gold-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          <Link to="/dashboard" aria-label="MyStudySpace dashboard" className="shrink-0">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
            {NAV.map((n) => {
              const active = pathname === n.to;
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={cn(
                    "relative flex items-center gap-2 whitespace-nowrap shrink-0 py-5 text-sm font-medium transition-all duration-200 hover:-translate-y-0.5 hover:text-foreground",
                    active ? `${n.activeColor} font-semibold` : "text-muted-foreground",
                  )}
                >
                  <n.icon className="size-4 shrink-0" />
                  <span>{n.label}</span>
                  {active ? (
                    <motion.span
                      layoutId="app-nav-beam"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className={cn(
                        "absolute inset-x-0 bottom-0 h-0.5 rounded-full shadow-glow",
                        n.beamColor,
                      )}
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Account menu"
                  className="size-10 rounded-full border-border bg-card shadow-card"
                >
                  <UserRound className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <span className="block text-xs text-muted-foreground">Signed in as</span>
                  <span className="block truncate text-sm font-medium">{email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={toggleTheme}>
                  {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  {theme === "dark" ? "Daylight Studio" : "Midnight Studio"}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setBackupOpen(true)}>
                  <DatabaseBackup className="size-4" /> Backup & restore
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={handleSignOut}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="size-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:pb-16">{children}</main>

      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-40 border-t glass-header pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map((n) => {
            const active = pathname === n.to;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium whitespace-nowrap transition-transform active:scale-95",
                  active ? "text-primary font-semibold" : "text-muted-foreground",
                )}
              >
                <n.icon className="size-4" />
                <span>{n.short}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <BackupDialog open={backupOpen} onOpenChange={setBackupOpen} />
    </div>
  );
}
