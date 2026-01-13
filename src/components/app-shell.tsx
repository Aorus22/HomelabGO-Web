import { useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Boxes,
  Gauge,
  HardDrive,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Server,
  Settings,
  Shield,
  Terminal,
  Users,
  Wrench,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/context/auth";
import { serverStorage } from "@/lib/api";
import { cn } from "@/lib/utils";

const userNav = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
  { label: "Deployments", to: "/deployments", icon: Gauge },
  { label: "Env Files", to: "/envfiles", icon: Shield },
  { label: "Volumes", to: "/volumes", icon: HardDrive },
  { label: "Settings", to: "/settings", icon: Settings },
];

const adminNav = [
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", to: "/admin/users", icon: Users },
  { label: "Docker", to: "/admin/docker", icon: Boxes },
  { label: "Tools", to: "/admin/tools", icon: Wrench },
  { label: "Settings", to: "/admin/settings", icon: Settings },
];

const adminToolsQuick = [
  { label: "Speedtest", to: "/admin/tools/speedtest", icon: LifeBuoy },
  { label: "Host Terminal", to: "/admin/tools/terminal", icon: Terminal },
  { label: "Firewall", to: "/admin/tools/firewall", icon: Shield },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [serverUrl, setServerUrl] = useState<string | null>(null);

  const isAdmin = user?.role === "admin";
  const navItems = useMemo(() => (isAdmin ? adminNav : userNav), [isAdmin]);

  useEffect(() => {
    serverStorage.get().then((url) => setServerUrl(url));
  }, []);

  const isRouteActive = (path: string) => {
    if (path === "/") return location.pathname === path;
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const userInitials = user?.username?.slice(0, 2).toUpperCase() || "HL";
  const serverLabel = serverUrl ? serverUrl.replace(/^https?:\/\//, "") : "Server not set";

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Server className="size-4" />
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-semibold">HomelabGO</span>
              <span className="text-xs text-muted-foreground">PaaS Control Panel</span>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={isRouteActive(item.to)} tooltip={item.label}>
                        <NavLink to={item.to}>
                          <Icon className="size-4" />
                          <span>{item.label}</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          {isAdmin ? (
            <>
              <SidebarSeparator />
              <SidebarGroup>
                <SidebarGroupLabel>Quick Tools</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {adminToolsQuick.map((item) => {
                      const Icon = item.icon;
                      return (
                        <SidebarMenuItem key={item.to}>
                          <SidebarMenuButton asChild isActive={isRouteActive(item.to)} tooltip={item.label}>
                            <NavLink to={item.to}>
                              <Icon className="size-4" />
                              <span>{item.label}</span>
                            </NavLink>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </>
          ) : null}
        </SidebarContent>
        <SidebarFooter>
          <div className="rounded-lg border border-border bg-card px-3 py-3">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs uppercase text-muted-foreground">Server</div>
              <div className="text-sm font-semibold truncate" title={serverLabel}>{serverLabel}</div>
            </div>
            <Badge variant="secondary" className="capitalize">
              {user?.role || "user"}
            </Badge>
          </div>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="bg-[radial-gradient(circle_at_top,_hsl(var(--accent)/0.28),_transparent_60%),radial-gradient(circle_at_20%_20%,_hsl(var(--primary)/0.12),_transparent_45%)]">
        <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur">
          <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <SidebarTrigger />
              <div className="min-w-0">
                <div className="text-sm font-semibold">{isAdmin ? "Admin Workspace" : "Workspace"}</div>
                <div className="text-xs text-muted-foreground truncate">{serverLabel}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2">
                    <Avatar className="size-7">
                      <AvatarFallback className="text-xs font-semibold">{userInitials}</AvatarFallback>
                    </Avatar>
                    <span className={cn("hidden text-sm font-medium md:inline", !user && "text-muted-foreground")}>
                      {user?.username || "User"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="flex items-center justify-between">
                    <span>{user?.username || "User"}</span>
                    {isAdmin ? <Badge variant="secondary">Admin</Badge> : null}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/server-config")}
                    className="gap-2">
                    <Server className="size-4" />
                    Server Config
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate(isAdmin ? "/admin/settings" : "/settings")} className="gap-2">
                    <Settings className="size-4" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleLogout} className="gap-2 text-destructive">
                    <Lock className="size-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>
        <main className="min-h-[calc(100svh-64px)] px-4 py-6 md:px-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
