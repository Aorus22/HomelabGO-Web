import { useEffect, useState } from "react";
import { Activity, Cpu, HardDrive, LayoutDashboard, Users } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FullPageLoader } from "@/components/states";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/context/auth";
import { adminApi, systemApi } from "@/lib/api";

interface Stats {
  cpu_percent: number;
  memory_percent: number;
  memory_used?: number;
  memory_total?: number;
  disk_percent: number;
  disk_used?: number;
  disk_total?: number;
  host_info: {
    hostname?: string;
    platform?: string;
    uptime?: number;
  };
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalContainers, setTotalContainers] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [statsData, users, containers] = await Promise.all([
        systemApi.getStats(),
        adminApi.listUsers().catch(() => []),
        adminApi.listAllContainers().catch(() => []),
      ]);
      setStats(statsData as Stats);
      setTotalUsers(users.length);
      setTotalContainers(containers.length);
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

  const formatBytes = (bytes = 0) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  if (isLoading) {
    return <FullPageLoader label="Loading admin dashboard" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.username || "Admin"}`}
        description="Full system management access"
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">CPU Usage</CardTitle>
            <Cpu className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{stats?.cpu_percent.toFixed(1)}%</div>
            <Progress value={stats?.cpu_percent || 0} className="mt-3" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">Memory</CardTitle>
            <Activity className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{stats?.memory_percent.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground">
              {formatBytes(stats?.memory_used)} / {formatBytes(stats?.memory_total)}
            </div>
            <Progress value={stats?.memory_percent || 0} className="mt-3" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">Disk</CardTitle>
            <HardDrive className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{stats?.disk_percent.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground">
              {formatBytes(stats?.disk_used)} / {formatBytes(stats?.disk_total)}
            </div>
            <Progress value={stats?.disk_percent || 0} className="mt-3" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">Total Users</CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-semibold text-blue-500">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">Registered accounts</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">Total Containers</CardTitle>
            <LayoutDashboard className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-semibold text-emerald-500">{totalContainers}</div>
            <p className="text-xs text-muted-foreground">Managed containers</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Host Info</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Hostname</span>
            <span className="font-medium">{stats?.host_info.hostname || "-"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Platform</span>
            <span className="font-medium">{stats?.host_info.platform || "-"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Uptime</span>
            <span className="font-medium">{formatUptime(stats?.host_info.uptime)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
