"use client";

import { createContext, useContext, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  Briefcase,
  CheckCheck,
  CreditCard,
  FolderGit2,
  LayoutGrid,
  Palette,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { DashboardUserMenu } from "@/components/dashboard/dashboard-user-menu";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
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
import { Separator } from "@/components/ui/separator";
import { APP_CONFIG } from "@/lib/config";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/modules/notifications/notifications.actions";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";

const DashboardContext = createContext(null);

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard must be used within DashboardShell.");
  }
  return context;
}

const PLATFORM_NAV = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  {
    label: "Clients",
    href: "/dashboard/clients",
    icon: Users,
    permission: PERMISSIONS.CLIENTS_VIEW,
  },
  {
    label: "Visa Cases",
    href: "/dashboard/cases",
    icon: Briefcase,
    permission: PERMISSIONS.CASES_VIEW,
  },
  {
    label: "Finance & Bookings",
    href: "/dashboard/finance",
    icon: Wallet,
    permission: PERMISSIONS.FINANCE_VIEW,
  },
  {
    label: "Team & Roles",
    href: "/dashboard/team",
    icon: ShieldCheck,
    permission: PERMISSIONS.TEAM_MANAGE,
  },
  {
    label: "Agency Branding",
    href: "/dashboard/agency",
    icon: Palette,
    permission: PERMISSIONS.SETTINGS_MANAGE,
  },
  {
    label: "Billing & Quota",
    href: "/dashboard/billing",
    icon: CreditCard,
    permission: PERMISSIONS.SETTINGS_MANAGE,
  },
];

const EXTERNAL_LINKS = [
  {
    label: "Repository",
    href: "https://github.com/vercel/next.js",
    icon: FolderGit2,
  },
  {
    label: "Documentation",
    href: "https://nextjs.org/docs",
    icon: BookOpen,
  },
];

function getPageTitle(pathname) {
  if (pathname?.startsWith("/dashboard/agency")) return "Agency Branding";
  if (pathname?.startsWith("/dashboard/billing")) return "Billing & Quota";
  if (pathname?.startsWith("/dashboard/finance")) return "Finance & Bookings";
  if (pathname?.startsWith("/dashboard/cases")) return "Visa Cases";
  if (pathname?.startsWith("/dashboard/clients")) return "Clients";
  if (pathname?.startsWith("/dashboard/team")) return "Team & Roles";
  if (pathname?.startsWith("/dashboard/settings/security")) return "Security settings";
  if (pathname?.startsWith("/dashboard/settings/appearance")) return "Appearance settings";
  if (pathname?.startsWith("/dashboard/settings")) return "Profile settings";
  return "Dashboard";
}

function NotificationBell({ initialNotifications = [] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [items, setItems] = useState(initialNotifications);

  const unreadCount = items.filter((n) => !n.readAt).length;

  function handleMarkRead(notification) {
    if (!notification.readAt) {
      setItems((prev) =>
        prev.map((n) =>
          n.id === notification.id ? { ...n, readAt: new Date() } : n
        )
      );
      startTransition(async () => {
        await markNotificationReadAction(notification.id);
        router.refresh();
      });
    }
    if (notification.link) {
      router.push(notification.link);
    }
  }

  function handleMarkAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date() })));
    startTransition(async () => {
      await markAllNotificationsReadAction();
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative size-8"
            aria-label="Notifications"
          />
        }
      >
        <Bell className="size-[18px]" />
        {unreadCount > 0 ? (
          <span className="absolute -top-0.5 -end-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 rounded-lg">
        <DropdownMenuGroup>
          <div className="flex items-center justify-between px-2 py-1.5">
            <DropdownMenuLabel className="p-0 text-xs font-semibold">
              Notifications ({unreadCount} unread)
            </DropdownMenuLabel>
            {unreadCount > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                disabled={isPending}
                onClick={handleMarkAllRead}
              >
                <CheckCheck className="size-3" />
                Mark all read
              </Button>
            ) : null}
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        {items.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            No notifications yet.
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {items.slice(0, 10).map((n) => (
              <DropdownMenuItem
                key={n.id}
                onClick={() => handleMarkRead(n)}
                className="flex cursor-pointer flex-col items-start gap-0.5 py-2"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`text-xs ${
                      n.readAt ? "font-normal text-muted-foreground" : "font-semibold text-foreground"
                    }`}
                  >
                    {n.title}
                  </span>
                  {!n.readAt ? (
                    <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                  ) : null}
                </div>
                <span className="line-clamp-2 text-[11px] text-muted-foreground">
                  {n.message}
                </span>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DashboardShell({
  user,
  settings,
  isPasswordConfirmed,
  initialNotifications = [],
  children,
}) {
  const pathname = usePathname();
  const [navigating, setNavigating] = useState(null);
  const effectivePath =
    navigating && navigating.from === pathname ? navigating.target : pathname;
  const pageTitle = getPageTitle(effectivePath);

  return (
    <DashboardContext.Provider
      value={{ user, settings, isPasswordConfirmed }}
    >
      <TooltipProvider delay={0}>
        <SidebarProvider>
          <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    size="lg"
                    tooltip={APP_CONFIG.name}
                    render={<Link href="/" />}
                  >
                    <div className="flex aspect-square size-8 items-center justify-center rounded-lg border border-sidebar-border bg-card">
                      <BrandLogo size={20} alt={APP_CONFIG.name} priority />
                    </div>
                    <div className="grid flex-1 text-start text-sm leading-tight">
                      <span className="truncate font-medium">{APP_CONFIG.name}</span>
                    </div>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>Platform</SidebarGroupLabel>
                <SidebarMenu>
                  {PLATFORM_NAV.filter(
                    (item) => !item.permission || hasPermission(user, item.permission)
                  ).map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === "/dashboard"
                        ? effectivePath === item.href
                        : effectivePath?.startsWith(item.href);
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          isActive={isActive}
                          tooltip={item.label}
                          render={
                            <Link
                              href={item.href}
                              prefetch={true}
                              onClick={() => {
                                if (pathname !== item.href) {
                                  setNavigating({ from: pathname, target: item.href });
                                }
                              }}
                            />
                          }
                          className="text-sm [&_svg]:size-[18px]"
                        >
                          <Icon />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroup>
            </SidebarContent>

            <SidebarFooter>
              <SidebarMenu>
                {EXTERNAL_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.label}>
                      <SidebarMenuButton
                        tooltip={item.label}
                        className="text-sm [&_svg]:size-[18px]"
                        render={
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                          />
                        }
                      >
                        <Icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>

              <DashboardUserMenu user={user} />
            </SidebarFooter>
          </Sidebar>

          <SidebarInset className="md:border md:border-border">
            <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4 sm:px-6">
              <div className="flex items-center gap-3">
                <SidebarTrigger className="size-8 [&_svg]:size-[18px]" />
                <Separator orientation="vertical" className="h-4" />
                <span className="text-sm font-medium text-foreground">
                  {pageTitle}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <NotificationBell initialNotifications={initialNotifications} />
                <ThemeToggle />
              </div>
            </header>

            <div className="flex flex-1 flex-col p-4 sm:p-6">{children}</div>
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    </DashboardContext.Provider>
  );
}
