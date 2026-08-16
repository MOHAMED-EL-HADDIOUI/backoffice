import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useIsMobile } from "@/hooks/useMobile";
import {
  Bell,
  CalendarDays,
  Check,
  FileText,
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  PanelLeft,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Users,
  WalletCards,
} from "lucide-react";
import type { NotificationFilter } from "@shared/notification-center";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";
import {
  nextTheme,
  useTheme,
  type ThemePreference,
} from "../contexts/ThemeContext";
import { useLanguage } from "../contexts/LanguageContext";
import { Button } from "./ui/button";

const menuItems = [
  { icon: LayoutDashboard, labelKey: "overview", path: "/" },
  { icon: Users, labelKey: "clients", path: "/clients" },
  { icon: CalendarDays, labelKey: "appointments", path: "/appointments" },
  { icon: FileText, labelKey: "documents", path: "/documents" },
  { icon: WalletCards, labelKey: "accounting", path: "/accounting" },
  { icon: Sparkles, labelKey: "assistant", path: "/assistant" },
  { icon: Settings, labelKey: "settings", path: "/settings" },
];

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) {
    return <DashboardLayoutSkeleton />;
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full">
          <div className="flex flex-col items-center gap-6">
            <h1 className="text-2xl font-semibold tracking-tight text-center">
              Connectez-vous pour continuer
            </h1>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              L’accès à cet espace nécessite une authentification Manus OAuth.
            </p>
          </div>
          <Button
            onClick={() => startLogin()}
            size="lg"
            className="w-full shadow-lg hover:shadow-xl transition-all"
          >
            Se connecter
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

function ThemeSwitcher({
  theme,
  resolvedTheme,
  setTheme,
  collapsed,
}: {
  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemePreference) => void;
  collapsed: boolean;
}) {
  const { t } = useLanguage();
  const options: Array<{
    value: ThemePreference;
    label: string;
    icon: typeof Sun;
  }> = [
    { value: "light", label: t("light"), icon: Sun },
    { value: "dark", label: t("dark"), icon: Moon },
    { value: "system", label: t("system"), icon: Monitor },
  ];
  const current = options.find(option => option.value === theme) ?? options[2];
  const CurrentIcon = current.icon;

  const switchTo = nextTheme(resolvedTheme);
  const SwitchIcon = resolvedTheme === "dark" ? Sun : Moon;

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setTheme(switchTo)}
        aria-pressed={resolvedTheme === "dark"}
        aria-label={
          resolvedTheme === "dark" ? t("switchToLight") : t("switchToDark")
        }
        className="mb-1 flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center"
      >
        <SwitchIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="group-data-[collapsible=icon]:hidden">
          {resolvedTheme === "dark" ? t("switchToLight") : t("switchToDark")}
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`${t("theme")} : ${current.label}`}
            className="mb-2 flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center"
          >
            <CurrentIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">
              {t("theme")} · {current.label}
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="w-44">
          {options.map(option => {
            const Icon = option.icon;
            return (
              <DropdownMenuItem
                key={option.value}
                onClick={() => setTheme(option.value)}
                aria-checked={theme === option.value}
                role="menuitemradio"
                className="cursor-pointer"
              >
                <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
                <span>{option.label}</span>
                {theme === option.value ? (
                  <span
                    className="ml-auto text-primary"
                    aria-label={t("selected")}
                  >
                    ✓
                  </span>
                ) : null}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function NotificationCenter({ collapsed }: { collapsed: boolean }) {
  const { t } = useLanguage();
  const utils = trpc.useUtils();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const allNotifications = trpc.notifications.list.useQuery({
    filter: "all",
    limit: 30,
  });
  const notifications = trpc.notifications.list.useQuery({ filter, limit: 30 });
  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => {
      void utils.notifications.list.invalidate();
    },
  });
  const markAllRead = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => {
      void utils.notifications.list.invalidate();
    },
  });
  const remove = trpc.notifications.delete.useMutation({
    onSuccess: () => {
      void utils.notifications.list.invalidate();
    },
  });
  const unread =
    allNotifications.data?.filter(item => !item.readAt).length ?? 0;

  useEffect(() => {
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      void allNotifications.refetch();
      void notifications.refetch();
      if (attempts >= 12) window.clearInterval(timer);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [allNotifications.refetch, notifications.refetch]);

  const labels: Array<{ value: NotificationFilter; label: string }> = [
    { value: "all", label: t("allNotifications") },
    { value: "unread", label: t("unreadOnly") },
    { value: "read", label: t("readOnly") },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${t("notifications")} ${unread ? `(${unread})` : ""}`}
          className="mb-2 flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center"
        >
          <span className="relative">
            <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
            {unread > 0 ? (
              <span
                className="absolute -right-2 -top-2 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] leading-4 text-destructive-foreground"
                aria-label={`${unread} ${t("unreadNotifications")}`}
              >
                {unread}
              </span>
            ) : null}
          </span>
          <span className="group-data-[collapsible=icon]:hidden">
            {t("notifications")}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="w-80">
        <div className="border-b px-3 py-2">
          <div className="flex items-center justify-between">
            <span className="font-medium">{t("notifications")}</span>
            {unread > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => markAllRead.mutate()}
              >
                {t("markAllAsRead")}
              </Button>
            ) : null}
          </div>
          <div
            className="mt-2 grid grid-cols-3 gap-1"
            role="tablist"
            aria-label={t("notificationFilters")}
          >
            {labels.map(item => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={filter === item.value}
                onClick={() => setFilter(item.value)}
                className="rounded px-1 py-1 text-[11px] text-muted-foreground hover:bg-accent hover:text-accent-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        {notifications.isLoading ? (
          <p className="p-3 text-sm text-muted-foreground">
            {t("loadingNotifications")}
          </p>
        ) : notifications.data?.length ? (
          notifications.data.map(item => (
            <div
              key={item.id}
              className="flex gap-2 border-b p-3 last:border-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {item.message}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex shrink-0 items-start gap-1">
                {!item.readAt ? (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    aria-label={t("markAsRead")}
                    onClick={() => markRead.mutate({ id: item.id })}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                ) : null}
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-destructive"
                  aria-label={t("deleteNotification")}
                  onClick={() => remove.mutate({ id: item.id })}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))
        ) : (
          <p className="p-3 text-sm text-muted-foreground">
            {t("noNotifications")}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { t, direction } = useLanguage();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const activeMenuItem = menuItems.find(item => item.path === location);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Aller au contenu principal
      </a>
      <div className="relative" ref={sidebarRef}>
        <Sidebar
          collapsible="icon"
          side={direction === "rtl" ? "right" : "left"}
          className="border-r-0 bg-card/90 backdrop-blur-xl"
          disableTransition={isResizing}
        >
          <SidebarHeader className="h-[4.5rem] justify-center border-b border-border/60">
            <div className="flex items-center gap-3 px-2 transition-all w-full">
              <button
                type="button"
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-accent rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                aria-label="Basculer la navigation"
              >
                <PanelLeft
                  className="h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </button>
              {!isCollapsed ? (
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src="/manus-storage/smb-backoffice-mark_285f862d.svg"
                    alt=""
                    className="h-8 w-8 shrink-0 rounded-lg"
                  />
                  <span className="truncate text-[0.78rem] font-extrabold uppercase tracking-[0.12em] text-foreground">
                    SMB <span className="text-primary">Back Office</span>
                  </span>
                </div>
              ) : null}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0">
            <SidebarMenu className="px-2 py-1">
              {menuItems.map(item => {
                const isActive = location === item.path;
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => setLocation(item.path)}
                      tooltip={t(item.labelKey)}
                      aria-current={isActive ? "page" : undefined}
                      className={`h-11 rounded-xl font-semibold transition-all duration-200 ${isActive ? "bg-primary/10 text-primary shadow-sm" : "text-muted-foreground hover:bg-accent/70 hover:text-foreground"}`}
                    >
                      <item.icon
                        className={`h-4 w-4 ${isActive ? "text-primary" : ""}`}
                      />
                      <span>{t(item.labelKey)}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarContent>

          <SidebarFooter className="p-3">
            <NotificationCenter collapsed={isCollapsed} />
            <ThemeSwitcher
              theme={theme}
              resolvedTheme={resolvedTheme}
              setTheme={setTheme}
              collapsed={isCollapsed}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-accent/50 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="h-9 w-9 border shrink-0">
                    <AvatarFallback className="text-xs font-medium">
                      {user?.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-medium truncate leading-none">
                      {user?.name || "-"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-1.5">
                      {user?.email || "-"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t("signOut")}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <div
          className={`absolute top-0 ${direction === "rtl" ? "left-0" : "right-0"} w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset className="app-shell min-h-screen">
        {isMobile && (
          <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border/70 bg-background/85 px-3 backdrop-blur-xl supports-[backdrop-filter]:backdrop-blur md:px-5">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="h-9 w-9 rounded-lg bg-background" />
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1">
                  <span className="tracking-tight text-foreground">
                    {activeMenuItem ? t(activeMenuItem.labelKey) : "Menu"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1560px] flex-1 p-4 outline-none sm:p-5 lg:p-8"
        >
          {children}
        </main>
      </SidebarInset>
    </>
  );
}
