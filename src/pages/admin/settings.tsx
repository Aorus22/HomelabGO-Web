import { useEffect, useState } from "react";
import { Plus, Power, ShieldCheck, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { adminApi } from "@/lib/api";

interface CloudflareInstance {
  id: number;
  token: string;
  container_id: string;
  status: string;
}

export default function AdminSettingsPage() {
  const [instances, setInstances] = useState<CloudflareInstance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newToken, setNewToken] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const fetchInstances = async () => {
    try {
      const data = await adminApi.listCloudflareInstances();
      setInstances(data);
    } catch (error) {
      console.error("Failed to fetch instances:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInstances();
  }, []);

  const createInstance = async () => {
    if (!newToken.trim()) return;
    setIsCreating(true);
    try {
      await adminApi.createCloudflareInstance(newToken.trim());
      setShowModal(false);
      setNewToken("");
      fetchInstances();
    } finally {
      setIsCreating(false);
    }
  };

  const startInstance = async (id: number) => {
    setActionLoading(id);
    try {
      await adminApi.startCloudflareInstance(id);
      fetchInstances();
    } finally {
      setActionLoading(null);
    }
  };

  const stopInstance = async (id: number) => {
    setActionLoading(id);
    try {
      await adminApi.stopCloudflareInstance(id);
      fetchInstances();
    } finally {
      setActionLoading(null);
    }
  };

  const deleteInstance = async (id: number) => {
    setActionLoading(id);
    try {
      await adminApi.deleteCloudflareInstance(id);
      fetchInstances();
    } finally {
      setActionLoading(null);
    }
  };

  if (isLoading) {
    return <FullPageLoader label="Loading settings" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Settings"
        description="Manage Cloudflare tunnel instances."
        actions={
          <Dialog open={showModal} onOpenChange={setShowModal}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 size-4" />
                Add Instance
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Cloudflare Instance</DialogTitle>
              </DialogHeader>
              <Input
                value={newToken}
                onChange={(event) => setNewToken(event.target.value)}
                placeholder="Tunnel token"
              />
              <Button onClick={createInstance} disabled={isCreating || !newToken.trim()}>
                {isCreating ? "Creating..." : "Create"}
              </Button>
            </DialogContent>
          </Dialog>
        }
      />

      <Card>
        <CardContent className="space-y-4 py-5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="size-4 text-primary" />
            Cloudflare Tunnels
          </div>

          {instances.length === 0 ? (
            <EmptyState title="No Cloudflare instances" description="Create a tunnel instance to get started." />
          ) : (
            <div className="grid gap-4">
              {instances.map((instance) => (
                <Card key={instance.id} className="border-border/70">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold">Instance #{instance.id}</div>
                        <div className="text-xs text-muted-foreground">Token: {instance.token}</div>
                      </div>
                      <Badge variant={instance.status === "running" ? "default" : "secondary"}>
                        {instance.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {instance.status === "running" ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => stopInstance(instance.id)}
                          disabled={actionLoading === instance.id}
                        >
                          <Power className="mr-2 size-3" />
                          Stop
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => startInstance(instance.id)}
                          disabled={actionLoading === instance.id}
                        >
                          <Power className="mr-2 size-3" />
                          Start
                        </Button>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm">
                            <Trash2 className="mr-2 size-3" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete instance?</AlertDialogTitle>
                            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteInstance(instance.id)}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
