"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Home, PiggyBank, Settings, Upload, WalletCards } from "lucide-react";
import { UserMenu } from "@/components/auth/UserMenu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import type { AuthUser } from "@/lib/auth/users";

const navigationItems = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/transactions", label: "Transações", icon: WalletCards },
  { href: "/settings/budgets", label: "Orçamento e metas", icon: PiggyBank },
  { href: "/import", label: "Importação", icon: Upload },
  { href: "/settings", label: "Configurações", icon: Settings, exact: true },
];

const isActivePath = (pathname: string, item: { href: string; exact?: boolean }) => {
  if (item.href === "/") return pathname === "/";
  if (item.exact) return pathname === item.href;
  return pathname.startsWith(item.href);
};

export function AppSidebar({ user }: { user: AuthUser | null }) {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <BarChart3 className="size-5" aria-hidden="true" />
          </div>
          <div>
            <strong className="block text-sm font-semibold">Personal Finance</strong>
            <span className="text-xs text-sidebar-foreground/70">Controle financeiro</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navegação</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map((item) => {
                const Icon = item.icon;

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={isActivePath(pathname, item)}>
                      <Link href={item.href}>
                        <Icon aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        {user ? (
          <div className="px-2 pb-2">
            <UserMenu user={user} />
          </div>
        ) : (
          <p className="px-2 pb-2 text-xs text-sidebar-foreground/60">Dashboard, captura e organização financeira.</p>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
