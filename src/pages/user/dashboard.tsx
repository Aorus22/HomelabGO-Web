import { useEffect, useState } from "react";
import { Activity, Cpu, Database, HardDrive, RefreshCw, Server } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/context/auth";
import { containersApi, systemApi } from "@/lib/api";

interface Stats {
  cpu_percent: number;
  memory_percent: number;
  disk_percent: number;
  host_info: {
    hostname?: string;
    platform?: string;
    uptime?: number;
  };
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [containerCount, setContainerCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [statsData, containers] = await Promise.all([
        systemApi.getStats(),
        containersApi.list().catch(() => []),
      ]);
      setStats(statsData as Stats);
      setContainerCount(containers.length);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatUptime = (seconds = 0) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  if (isLoading) {
    return <FullPageLoader label="Loading dashboard" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Selamat datang, ${user?.username || "User"}!`}
        description="Kelola homelab Anda dengan mudah."
        actions={
          <Button variant="secondary" onClick={fetchData}>
            <RefreshCw className="mr-2 size-4" />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">CPU Usage</CardTitle>
            <Cpu className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{stats?.cpu_percent?.toFixed(1) || "0"}%</div>
            <Progress value={stats?.cpu_percent || 0} className="mt-3" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">Memory</CardTitle>
            <Activity className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{stats?.memory_percent?.toFixed(1) || "0"}%</div>
            <Progress value={stats?.memory_percent || 0} className="mt-3" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">Disk</CardTitle>
            <HardDrive className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{stats?.disk_percent?.toFixed(1) || "0"}%</div>
            <Progress value={stats?.disk_percent || 0} className="mt-3" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">Host Info</CardTitle>
            <Server className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Hostname</span>
              <span className="font-medium">{stats?.host_info?.hostname || "-"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Platform</span>
              <span className="font-medium">{stats?.host_info?.platform || "-"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Uptime</span>
              <span className="font-medium">{formatUptime(stats?.host_info?.uptime)}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">Containers</CardTitle>
            <Database className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-semibold text-primary">{containerCount}</div>
            <p className="text-sm text-muted-foreground">Running containers</p>
            <div className="mt-4 flex items-center gap-2">
              <Badge variant="outline">net_user_{user?.id || "?"}</Badge>
              <span className="text-xs text-muted-foreground">User network</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/60">
        <CardContent className="flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-sm font-semibold">Session</div>
            <div className="text-xs text-muted-foreground">Keluar dari dashboard saat ini.</div>
          </div>
          <Button variant="destructive" onClick={logout}>
            Logout
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
