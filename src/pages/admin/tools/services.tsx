import { useEffect, useMemo, useState } from "react";
import { FileText, MoreHorizontal, Pause, Play, Plus, RefreshCw, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { adminApi } from "@/lib/api";

interface ServiceItem {
  name: string;
  load_state: string;
  active_state: string;
  sub_state: string;
  description: string;
  path: string;
}

export default function AdminServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"managed" | "system">("managed");

  const [logsOpen, setLogsOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [logs, setLogs] = useState("");
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newExec, setNewExec] = useState("");
  const [newDir, setNewDir] = useState("/root");
  const [newUser, setNewUser] = useState("root");

  const fetchData = async () => {
    try {
      const res = await adminApi.listServices();
      setServices(res || []);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const managedServices = useMemo(
    () => services.filter((service) => service.path?.startsWith("/etc/systemd/system/")),
    [services]
  );
  const handleAction = async (serviceName: string, action: string) => {
    await adminApi.serviceAction(serviceName, action);
    fetchData();
  };

  const handleViewLogs = async (service: ServiceItem) => {
    setSelectedService(service);
    setLogsOpen(true);
    setLoadingLogs(true);
    try {
      const res = await adminApi.getServiceLogs(service.name);
      setLogs(res.logs);
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleCreate = async () => {
    if (!newName.trim() || !newExec.trim()) return;
    setCreating(true);
    try {
      await adminApi.createService({
        name: newName,
        description: newDesc,
        exec_start: newExec,
        directory: newDir,
        user: newUser,
        auto_start: true,
      });
      setCreateOpen(false);
      setNewName("");
      setNewDesc("");
      setNewExec("");
      fetchData();
    } finally {
      setCreating(false);
    }
  };

  if (isLoading) {
    return <FullPageLoader label="Loading services" />;
  }

  const activeCount = services.filter((service) => service.active_state === "active").length;

  const renderTable = (rows: ServiceItem[]) => (
    <div className="overflow-x-auto rounded-xl border border-border bg-card/60">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Path</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((service) => (
            <TableRow key={service.name}>
              <TableCell className="py-2">
                <div className="font-semibold">{service.name}</div>
                <div className="text-xs text-muted-foreground">{service.sub_state}</div>
              </TableCell>
              <TableCell className="py-2 text-xs text-muted-foreground">
                {service.description || "-"}
              </TableCell>
              <TableCell className="py-2">
                <Badge variant={service.active_state === "active" ? "default" : "secondary"}>
                  {service.active_state.toUpperCase()}
                </Badge>
              </TableCell>
              <TableCell className="py-2">
                <span className="max-w-[320px] truncate text-xs text-muted-foreground">
                  {service.path || "-"}
                </span>
              </TableCell>
              <TableCell className="py-2 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {service.active_state === "active" ? (
                      <DropdownMenuItem onClick={() => handleAction(service.name, "stop")}>
                        <Pause className="mr-2 size-4" />
                        Stop
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onClick={() => handleAction(service.name, "start")}>
                        <Play className="mr-2 size-4" />
                        Start
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => handleAction(service.name, "restart")}>
                      <RefreshCw className="mr-2 size-4" />
                      Restart
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleViewLogs(service)}>
                      <FileText className="mr-2 size-4" />
                      View Logs
                    </DropdownMenuItem>
                    {activeTab === "managed" ? (
                      <>
                        <DropdownMenuSeparator />
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem onSelect={(event) => event.preventDefault()} className="text-destructive">
                              <Trash2 className="mr-2 size-4" />
                              Delete
                            </DropdownMenuItem>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete service?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove the unit file for {service.name}.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => adminApi.deleteService(service.name).then(fetchData)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </>
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Services"
        description="Manage systemd services."
        actions={
          activeTab === "managed" ? (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 size-4" />
                  New Service
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-xl">
                <DialogHeader>
                  <DialogTitle>Create Service</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Input
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="my-app"
                  />
                  <Input
                    value={newDesc}
                    onChange={(event) => setNewDesc(event.target.value)}
                    placeholder="Description"
                  />
                  <Input
                    value={newExec}
                    onChange={(event) => setNewExec(event.target.value)}
                    placeholder="/usr/bin/node /path/app.js"
                  />
                  <div className="grid gap-3 md:grid-cols-2">
                    <Input
                      value={newDir}
                      onChange={(event) => setNewDir(event.target.value)}
                      placeholder="/root"
                    />
                    <Input
                      value={newUser}
                      onChange={(event) => setNewUser(event.target.value)}
                      placeholder="root"
                    />
                  </div>
                  <Button onClick={handleCreate} disabled={creating}>
                    {creating ? "Creating..." : "Create Service"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          ) : null
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Total Services</div>
            <div className="text-2xl font-semibold">{services.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Active</div>
            <div className="text-2xl font-semibold">{activeCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Managed</div>
            <div className="text-2xl font-semibold">{managedServices.length}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "managed" | "system")}>
        <TabsList>
          <TabsTrigger value="managed">Managed</TabsTrigger>
          <TabsTrigger value="system">System (All)</TabsTrigger>
        </TabsList>
        <TabsContent value="managed" className="space-y-4">
          {managedServices.length === 0 ? (
            <EmptyState title="No services found" description="No services available." />
          ) : (
            renderTable(managedServices)
          )}
        </TabsContent>
        <TabsContent value="system" className="space-y-4">
          {services.length === 0 ? (
            <EmptyState title="No services found" description="No services available." />
          ) : (
            renderTable(services)
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={logsOpen} onOpenChange={setLogsOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selectedService?.name} Logs</DialogTitle>
          </DialogHeader>
          <Textarea
            value={loadingLogs ? "Loading logs..." : logs}
            readOnly
            className="min-h-[320px] font-mono text-xs"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
