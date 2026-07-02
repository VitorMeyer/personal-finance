"use client";

import Link from "next/link";
import { LogOut, Settings } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AuthUser } from "@/lib/auth/users";

import { useLogout } from "./use-logout";

type UserMenuProps = {
  compact?: boolean;
  user: AuthUser;
};

const getInitials = (user: AuthUser) => {
  const source = user.name?.trim() || user.email;
  return source
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

export function UserMenu({ compact = false, user }: UserMenuProps) {
  const { isLoggingOut, logout } = useLogout();
  const initials = getInitials(user);

  if (compact) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label="Abrir menu do usuário"
            className="size-11 rounded-full border border-border bg-card text-sm font-semibold text-foreground hover:bg-muted md:size-10"
            size="icon-lg"
            variant="ghost"
          >
            {initials}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">{user.name ?? "Usuário"}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <Settings className="size-4" />
                <span>Configurações</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={isLoggingOut} onSelect={logout} variant="destructive">
            <LogOut className="size-4" />
            <span>{isLoggingOut ? "Saindo..." : "Sair"}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-sidebar-border/60 bg-sidebar-accent/40 p-2">
      <div className="flex size-10 items-center justify-center rounded-full bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-sidebar-foreground">{user.name ?? "Usuário"}</p>
        <p className="truncate text-xs text-sidebar-foreground/70">{user.email}</p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button aria-label="Abrir menu do usuário" size="icon" variant="ghost">
            <Settings className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">{user.name ?? "Usuário"}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <Settings className="size-4" />
                <span>Configurações</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={isLoggingOut} onSelect={logout} variant="destructive">
            <LogOut className="size-4" />
            <span>{isLoggingOut ? "Saindo..." : "Sair"}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
