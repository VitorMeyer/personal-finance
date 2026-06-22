"use client";

import { usePathname } from "next/navigation";

import { UserMenu } from "@/components/auth/UserMenu";
import { AppSidebar } from "@/components/app-sidebar";
import { FinancialContextProvider, FinancialContextSwitch } from "@/components/financial-context-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { AuthUser } from "@/lib/auth/users";

const PUBLIC_AUTH_PATHS = new Set(["/login", "/register"]);

export function AppShell({ children, user }: Readonly<{ children: React.ReactNode; user: AuthUser | null }>) {
  const pathname = usePathname();

  if (PUBLIC_AUTH_PATHS.has(pathname)) {
    return (
      <TooltipProvider>
        <main className="min-h-screen bg-background text-foreground">
          <div className="absolute right-4 top-4">
            <ThemeToggle />
          </div>
          <div className="flex min-h-screen items-center justify-center p-4 md:p-6">
            {children}
          </div>
        </main>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <FinancialContextProvider>
        <SidebarProvider>
          <AppSidebar user={user} />
          <SidebarInset>
            <header className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-3 border-b bg-background/95 px-4 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/80">
              <SidebarTrigger />
              <span className="text-sm font-medium text-muted-foreground">Personal Finance</span>
              <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
                <FinancialContextSwitch />
                <ThemeToggle />
                {user ? <UserMenu compact user={user} /> : null}
              </div>
            </header>
            {children}
          </SidebarInset>
        </SidebarProvider>
      </FinancialContextProvider>
    </TooltipProvider>
  );
}
