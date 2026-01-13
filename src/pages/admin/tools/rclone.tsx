import { useEffect, useState } from "react";
import { Cloud, CloudDownload, MoreHorizontal, Plus, RefreshCcw, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { adminApi } from "@/lib/api";

const PROVIDERS = [
  {
    label: "Google Drive",
    value: "drive",
    description: "Requires OAuth token. Use rclone authorize drive to generate one.",
    fields: [
      { key: "client_id", label: "Client ID" },
      { key: "client_secret", label: "Client Secret" },
      { key: "token", label: "Access Token JSON", multiline: true, placeholder: "{\"access_token\":\"...\"}" },
    ],
  },
  {
    label: "S3 / Minio",
    value: "s3",
    description: "Compatible with AWS, Minio, DigitalOcean Spaces, etc.",
    fields: [
      { key: "provider", label: "Provider", default: "AWS" },
      { key: "access_key_id", label: "Access Key" },
      { key: "secret_access_key", label: "Secret Key" },
      { key: "region", label: "Region" },
      { key: "endpoint", label: "Endpoint" },
    ],
  },
  {
    label: "SMB / CIFS",
    value: "smb",
    description: "Windows Network Share",
    fields: [
      { key: "host", label: "Host / IP" },
      { key: "user", label: "Username" },
      { key: "pass", label: "Password" },
    ],
  },
  {
    label: "SFTP (SSH)",
    value: "sftp",
    description: "Secure File Transfer over SSH",
    fields: [
      { key: "host", label: "Host / IP" },
      { key: "user", label: "Username" },
      { key: "pass", label: "Password" },
    ],
  },
  {
    label: "Dropbox",
    value: "dropbox",
    description: "Requires OAuth token from rclone authorize dropbox.",
    fields: [
      { key: "client_id", label: "Client ID" },
      { key: "client_secret", label: "Client Secret" },
      { key: "token", label: "Token JSON", multiline: true },
    ],
  },
  {
    label: "Custom",
    value: "custom",
    description: "Manual configuration for other providers.",
    fields: [],
  },
];

export default function AdminRclonePage() {
  const [remotes, setRemotes] = useState<string[]>([]);
  const [isInstalled, setIsInstalled] = useState(true);
  const [isInstalling, setIsInstalling] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [provider, setProvider] = useState(PROVIDERS[0]);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [customKey, setCustomKey] = useState("");
  const [customValue, setCustomValue] = useState("");

  const [mountOpen, setMountOpen] = useState(false);
  const [selectedRemote, setSelectedRemote] = useState("");
  const [mountPath, setMountPath] = useState("/mnt/");

  const [syncOpen, setSyncOpen] = useState(false);
  const [syncSource, setSyncSource] = useState("");
  const [syncDest, setSyncDest] = useState("");

  const fetchData = async () => {
    try {
      const status = await adminApi.getRcloneStatus();
      setIsInstalled(status.installed);
      if (status.installed) {
        const res = await adminApi.listRcloneRemotes();
        setRemotes(res || []);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleInstall = async () => {
    setIsInstalling(true);
    try {
      await adminApi.installRclone();
      fetchData();
    } finally {
      setIsInstalling(false);
    }
  };

  const handleCreateRemote = async () => {
    if (!newName.trim()) return;
    const config: Record<string, string> = {};
    for (const [key, value] of Object.entries(formValues)) {
      if (value?.trim()) config[key] = value.trim();
    }
    await adminApi.createRcloneRemote(newName.trim(), provider.value, config);
    setAddOpen(false);
    setNewName("");
    setFormValues({});
    fetchData();
  };

  const handleMount = async () => {
    if (!selectedRemote || !mountPath.trim()) return;
    await adminApi.mountRcloneRemote(selectedRemote, mountPath.trim());
    setMountOpen(false);
  };

  const handleSync = async () => {
    if (!syncSource.trim() || !syncDest.trim()) return;
    await adminApi.syncRclone(syncSource.trim(), syncDest.trim());
    setSyncOpen(false);
  };

  if (isLoading) {
    return <FullPageLoader label="Loading rclone" />;
  }

  if (!isInstalled) {
    return (
      <div className="space-y-6">
        <PageHeader title="Rclone Manager" description="Install rclone to manage cloud storage." />
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-10">
            <CloudDownload className="size-10 text-primary" />
            <div className="text-lg font-semibold">Rclone Missing</div>
            <p className="text-sm text-muted-foreground">Install rclone to enable cloud storage mounts.</p>
            <Button onClick={handleInstall} disabled={isInstalling}>
              {isInstalling ? "Installing..." : "Install Rclone"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rclone Manager"
        description="Manage cloud remotes, mounts, and sync jobs."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Dialog open={syncOpen} onOpenChange={setSyncOpen}>
              <DialogTrigger asChild>
                <Button variant="secondary">
                  <RefreshCcw className="mr-2 size-4" />
                  Sync
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Rclone Sync</DialogTitle>
                </DialogHeader>
                <Input value={syncSource} onChange={(event) => setSyncSource(event.target.value)} placeholder="Source" />
                <Input value={syncDest} onChange={(event) => setSyncDest(event.target.value)} placeholder="Destination" />
                <Button onClick={handleSync}>Start Sync</Button>
              </DialogContent>
            </Dialog>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 size-4" />
                  Add Remote
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add Rclone Remote</DialogTitle>
                </DialogHeader>
                <ScrollArea className="max-h-[65vh] pr-2">
                  <div className="space-y-4">
                    <Input
                      value={newName}
                      onChange={(event) => setNewName(event.target.value)}
                      placeholder="Remote name (e.g. mydrive)"
                    />

                    <div className="space-y-2">
                      <Select
                        value={provider.value}
                        onValueChange={(value) => {
                          const next = PROVIDERS.find((item) => item.value === value) || PROVIDERS[0];
                          setProvider(next);
                          setFormValues({});
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Provider" />
                        </SelectTrigger>
                        <SelectContent>
                          {PROVIDERS.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">{provider.description}</p>
                    </div>

                    {provider.fields.map((field) => (
                      <div key={field.key} className="space-y-1">
                        <label className="text-xs text-muted-foreground">{field.label}</label>
                        {field.multiline ? (
                          <Textarea
                            value={formValues[field.key] || field.default || ""}
                            onChange={(event) =>
                              setFormValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                            }
                            placeholder={field.placeholder}
                          />
                        ) : (
                          <Input
                            value={formValues[field.key] || field.default || ""}
                            onChange={(event) =>
                              setFormValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                            }
                            placeholder={field.placeholder}
                          />
                        )}
                      </div>
                    ))}

                    {provider.value === "custom" ? (
                      <div className="space-y-2">
                        <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
                          <Input value={customKey} onChange={(event) => setCustomKey(event.target.value)} placeholder="Key" />
                          <Input value={customValue} onChange={(event) => setCustomValue(event.target.value)} placeholder="Value" />
                          <Button
                            onClick={() => {
                              if (customKey.trim()) {
                                setFormValues((prev) => ({ ...prev, [customKey]: customValue }));
                                setCustomKey("");
                                setCustomValue("");
                              }
                            }}
                          >
                            Add
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(formValues).map(([key, value]) => (
                            <Badge key={key} variant="secondary">
                              {key}={value}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <Button onClick={handleCreateRemote}>Create Remote</Button>
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Status</div>
            <div className="text-2xl font-semibold">{isInstalled ? "Installed" : "Missing"}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Remotes</div>
            <div className="text-2xl font-semibold">{remotes.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Mount Path</div>
            <div className="text-sm font-semibold">{mountPath}</div>
          </CardContent>
        </Card>
      </div>

      {remotes.length === 0 ? (
        <EmptyState title="No remotes" description="Add your first rclone remote." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Remote</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {remotes.map((item) => (
                <TableRow key={item}>
                  <TableCell className="py-2">
                    <div className="flex items-center gap-2">
                      <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <Cloud className="size-4" />
                      </div>
                      <span className="font-semibold">{item}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">Remote</TableCell>
                  <TableCell className="py-2 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedRemote(item);
                            setMountOpen(true);
                          }}
                        >
                          <CloudDownload className="mr-2 size-4" />
                          Mount
                        </DropdownMenuItem>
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
                              <AlertDialogTitle>Delete remote?</AlertDialogTitle>
                              <AlertDialogDescription>Remove {item} from rclone config.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => adminApi.deleteRcloneRemote(item).then(fetchData)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={mountOpen} onOpenChange={setMountOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mount {selectedRemote}</DialogTitle>
          </DialogHeader>
          <Input value={mountPath} onChange={(event) => setMountPath(event.target.value)} placeholder="/mnt/cloud" />
          <Button onClick={handleMount}>Mount</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
