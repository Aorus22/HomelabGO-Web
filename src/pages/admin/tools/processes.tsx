import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Skull } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminApi } from "@/lib/api";

interface ProcessItem {
  pid: string;
  user: string;
  cpu: string;
  memory: string;
  command: string;
}

export default function AdminProcessesPage() {
  const [processes, setProcesses] = useState<ProcessItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isKilling, setIsKilling] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.listProcesses();
      setProcesses(res || []);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleKill = async (pid: string) => {
    setIsKilling(pid);
    try {
      await adminApi.killProcess(pid);
      setProcesses((prev) => prev.filter((proc) => proc.pid !== pid));
    } finally {
      setIsKilling(null);
    }
  };

  const stats = useMemo(() => {
    const parsed = processes.map((proc) => ({
      ...proc,
      cpuValue: Number(proc.cpu) || 0,
      memValue: Number(proc.memory) || 0,
    }));
    const topCpu = parsed.reduce((acc, cur) => (cur.cpuValue > acc.cpuValue ? cur : acc), parsed[0]);
    const topMem = parsed.reduce((acc, cur) => (cur.memValue > acc.memValue ? cur : acc), parsed[0]);
    return {
      total: processes.length,
      topCpu,
      topMem,
    };
  }, [processes]);

  if (isLoading) {
    return <FullPageLoader label="Loading processes" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Process Manager"
        description="Monitor and terminate running processes."
        actions={
          <Button variant="secondary" onClick={fetchData}>
            <RefreshCw className="mr-2 size-4" />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Total Processes</div>
            <div className="text-2xl font-semibold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Top CPU</div>
            <div className="truncate text-sm font-semibold">{stats.topCpu?.command || "-"}</div>
            <Badge variant="secondary">CPU {stats.topCpu?.cpuValue.toFixed(1) || "0"}%</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Top Memory</div>
            <div className="truncate text-sm font-semibold">{stats.topMem?.command || "-"}</div>
            <Badge variant="secondary">MEM {stats.topMem?.memValue.toFixed(1) || "0"}%</Badge>
          </CardContent>
        </Card>
      </div>

      {processes.length === 0 ? (
        <EmptyState title="No processes found" description="No processes reported by the system." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Command</TableHead>
                <TableHead>PID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>CPU</TableHead>
                <TableHead>Memory</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {processes.map((item) => (
                <TableRow key={item.pid}>
                  <TableCell className="py-2">
                    <div className="max-w-[420px] truncate font-mono text-xs">{item.command}</div>
                  </TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">{item.pid}</TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">{item.user}</TableCell>
                  <TableCell className="py-2">
                    <Badge variant="secondary">CPU {item.cpu}%</Badge>
                  </TableCell>
                  <TableCell className="py-2">
                    <Badge variant="outline">MEM {item.memory}%</Badge>
                  </TableCell>
                  <TableCell className="py-2 text-right">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" disabled={isKilling === item.pid}>
                          <Skull className="mr-2 size-4" />
                          {isKilling === item.pid ? "Killing..." : "Kill"}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Kill process?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will terminate {item.command} (PID {item.pid}).
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleKill(item.pid)}>Kill</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
