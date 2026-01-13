import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Activity,
  Download,
  FolderOpen,
  Play,
  Power,
  RefreshCw,
  RotateCcw,
  Terminal,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { containersApi } from "@/lib/api";
import { cn } from "@/lib/utils";

interface ContainerDetail {
  id: string;
  name: string;
  image: string;
  status: string;
  state: string;
  project_name: string;
  service_name: string;
}

export default function ContainerDetailPage() {
  const { id } = useParams();
  const [container, setContainer] = useState<ContainerDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    cpu_percent: number;
    memory_usage: number;
    memory_limit: number;
    memory_percent: number;
    network_rx: number;
    network_tx: number;
  } | null>(null);
  const [mounts, setMounts] = useState<
    Array<{ type: string; source: string; destination: string; mode: string; rw: boolean }>
  >([]);

  const fetchContainer = async () => {
    try {
      const data = await containersApi.list();
      const found = data.find((entry) => entry.id === id || entry.id.startsWith(id || ""));
      setContainer(found || null);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!id) return;
    try {
      const data = await containersApi.stats(id);
      setStats(data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const fetchMounts = async () => {
    if (!id) return;
    try {
      const data = await containersApi.mounts(id);
      setMounts(data);
    } catch (error) {
      console.error("Failed to fetch mounts:", error);
    }
  };

  useEffect(() => {
    if (id) {
      fetchContainer();
      fetchStats();
      fetchMounts();
    }
  }, [id]);

  const handleAction = async (action: "start" | "stop" | "restart" | "pull" | "recreate") => {
    if (!container) return;
    setActionLoading(action);
    try {
      if (action === "start") await containersApi.start(container.id);
      if (action === "stop") await containersApi.stop(container.id);
      if (action === "restart") await containersApi.restart(container.id);
      if (action === "pull") await containersApi.pull(container.id);
      if (action === "recreate") await containersApi.recreate(container.id);
      await fetchContainer();
      await fetchStats();
      await fetchMounts();
    } finally {
      setActionLoading(null);
    }
  };

  if (isLoading) {
    return <FullPageLoader label="Loading container" />;
  }

  if (!container) {
    return <EmptyState title="Container not found" description="We could not locate this container." />;
  }

  const stateColor = container.state === "running" ? "bg-green-500" : container.state === "exited" ? "bg-red-500" : "bg-yellow-500";

  return (
    <div className="space-y-6">
      <PageHeader
        title={container.name}
        description={`Container ${container.id.slice(0, 12)}`}
        actions={
          <Button variant="secondary" onClick={fetchContainer}>
            <RefreshCw className="mr-2 size-4" />
            Refresh
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Overview</CardTitle>
          <Badge variant="outline" className="capitalize">
            {container.status}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">State</span>
            <div className="flex items-center gap-2">
              <span className={cn("size-2 rounded-full", stateColor)} />
              <span className="capitalize">{container.state}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Image</span>
            <span className="font-medium">{container.image}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Project</span>
            <span className="font-medium">{container.project_name || "-"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Service</span>
            <span className="font-medium">{container.service_name || "-"}</span>
          </div>
        </CardContent>
      </Card>

      {container.state === "running" && stats ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Resource Usage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">CPU</span>
                <span className="font-medium">{stats.cpu_percent.toFixed(1)}%</span>
              </div>
              <Progress value={stats.cpu_percent} className="mt-2" />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Memory</span>
                <span className="font-medium">
                  {(stats.memory_usage / 1024 / 1024).toFixed(1)} MB / {(stats.memory_limit / 1024 / 1024 / 1024).toFixed(1)} GB
                </span>
              </div>
              <Progress value={stats.memory_percent} className="mt-2" />
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Download className="size-4" />
                RX: {(stats.network_rx / 1024 / 1024).toFixed(1)} MB
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Activity className="size-4" />
                TX: {(stats.network_tx / 1024 / 1024).toFixed(1)} MB
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {mounts.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Mounts / Volumes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {mounts.map((mount, index) => (
              <div key={`${mount.destination}-${index}`} className="rounded-lg border border-border p-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{mount.destination}</span>
                  <Badge variant="secondary">{mount.mode || (mount.rw ? "rw" : "ro")}</Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">{mount.source}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Controls</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {container.state !== "running" ? (
            <Button onClick={() => handleAction("start")} disabled={actionLoading !== null}>
              <Play className="mr-2 size-4" />
              Start
            </Button>
          ) : (
            <Button variant="destructive" onClick={() => handleAction("stop")} disabled={actionLoading !== null}>
              <Power className="mr-2 size-4" />
              Stop
            </Button>
          )}
          <Button variant="secondary" onClick={() => handleAction("restart")} disabled={actionLoading !== null}>
            <RotateCcw className="mr-2 size-4" />
            Restart
          </Button>
          <Button variant="secondary" onClick={() => handleAction("pull")} disabled={actionLoading !== null}>
            <Download className="mr-2 size-4" />
            Pull Image
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={actionLoading !== null}>
                <RefreshCw className="mr-2 size-4" />
                Recreate
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Recreate container?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will stop and remove the current container, then create a new one.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleAction("recreate")}>Recreate</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button variant="outline" asChild>
            <Link to={`/containers/${container.id}/logs`}>
              <Activity className="mr-2 size-4" />
              Logs
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={`/containers/${container.id}/exec`}>
              <Terminal className="mr-2 size-4" />
              Terminal
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={`/containers/${container.id}/files`}>
              <FolderOpen className="mr-2 size-4" />
              Files
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
