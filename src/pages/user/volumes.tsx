import { useEffect, useState } from "react";
import { Download, MoreVertical, Plus, Upload } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { tokenStorage, volumesApi } from "@/lib/api";

interface Volume {
  id: number;
  name: string;
  volume_name: string;
  mount_path: string;
  created_at: string;
}

export default function VolumesPage() {
  const [volumes, setVolumes] = useState<Volume[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [newVolumeName, setNewVolumeName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [showUpload, setShowUpload] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const fetchVolumes = async () => {
    try {
      const data = await volumesApi.list();
      setVolumes(data);
    } catch (error) {
      console.error("Failed to fetch volumes:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVolumes();
  }, []);

  const handleCreate = async () => {
    if (!newVolumeName.trim()) return;
    setIsCreating(true);
    try {
      await volumesApi.create(newVolumeName.trim());
      setNewVolumeName("");
      setShowCreate(false);
      fetchVolumes();
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (volume: Volume) => {
    await volumesApi.delete(volume.id);
    fetchVolumes();
  };

  const handleDownload = async (volume: Volume) => {
    const token = await tokenStorage.get();
    const downloadUrl = await volumesApi.getDownloadUrl(volume.id);
    const response = await fetch(downloadUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (!response.ok) {
      throw new Error("Download failed");
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${volume.name}.tar.gz`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (!uploadName.trim() || !uploadFile) return;
    setIsUploading(true);
    try {
      await volumesApi.upload(uploadName.trim(), uploadFile);
      setUploadName("");
      setUploadFile(null);
      setShowUpload(false);
      fetchVolumes();
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return <FullPageLoader label="Loading volumes" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Volumes"
        description="Manage persistent storage for your services."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Dialog open={showCreate} onOpenChange={setShowCreate}>
              <DialogTrigger asChild>
                <Button variant="secondary">
                  <Plus className="mr-2 size-4" />
                  Create Volume
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Volume</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Input
                    value={newVolumeName}
                    onChange={(event) => setNewVolumeName(event.target.value)}
                    placeholder="mydata"
                  />
                  <Button onClick={handleCreate} disabled={isCreating || !newVolumeName.trim()}>
                    {isCreating ? "Creating..." : "Create"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={showUpload} onOpenChange={setShowUpload}>
              <DialogTrigger asChild>
                <Button>
                  <Upload className="mr-2 size-4" />
                  Upload Volume
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload Volume</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Input
                    value={uploadName}
                    onChange={(event) => setUploadName(event.target.value)}
                    placeholder="mydata"
                  />
                  <Input
                    type="file"
                    accept=".tar,.gz,.tar.gz"
                    onChange={(event) => setUploadFile(event.target.files?.[0] || null)}
                  />
                  <Button onClick={handleUpload} disabled={isUploading || !uploadName.trim() || !uploadFile}>
                    {isUploading ? "Uploading..." : "Upload"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {volumes.length === 0 ? (
        <EmptyState
          title="No volumes"
          description="Create a volume to store persistent data."
        />
      ) : (
        <div className="grid gap-4">
          {volumes.map((volume) => (
            <Card key={volume.id} className="border-border/70">
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div>
                  <div className="font-semibold">{volume.name}</div>
                  <div className="text-xs text-muted-foreground">{volume.mount_path}</div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleDownload(volume)}>
                      <Download className="mr-2 size-4" />
                      Download
                    </DropdownMenuItem>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem>Delete</DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete volume?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will remove {volume.name}. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(volume)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
