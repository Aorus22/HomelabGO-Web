import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FilePlus, MoreVertical, Plus } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { envFilesApi } from "@/lib/api";

interface EnvFile {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export default function EnvFilesPage() {
  const navigate = useNavigate();
  const [envFiles, setEnvFiles] = useState<EnvFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const fetchEnvFiles = async () => {
    try {
      const data = await envFilesApi.list();
      setEnvFiles(data);
    } catch (error) {
      console.error("Failed to fetch env files:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEnvFiles();
  }, []);

  const handleCreate = async () => {
    if (!newFileName.trim()) return;
    setIsCreating(true);
    try {
      const created = await envFilesApi.create(newFileName.trim(), "");
      setShowCreate(false);
      setNewFileName("");
      navigate(`/envfiles/${created.id}`);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (envFile: EnvFile) => {
    await envFilesApi.delete(envFile.id);
    fetchEnvFiles();
  };

  if (isLoading) {
    return <FullPageLoader label="Loading env files" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Env Files"
        description="Manage shared environment variables."
        actions={
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 size-4" />
                New Env File
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Env File</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <Input
                  value={newFileName}
                  onChange={(event) => setNewFileName(event.target.value)}
                  placeholder="database.env"
                />
                <Button onClick={handleCreate} disabled={isCreating || !newFileName.trim()}>
                  {isCreating ? "Creating..." : "Create"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {envFiles.length === 0 ? (
        <EmptyState
          title="No env files"
          description="Create an env file to manage environment variables."
        />
      ) : (
        <div className="grid gap-4">
          {envFiles.map((envFile) => (
            <Card key={envFile.id} className="border-border/70">
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FilePlus className="size-4" />
                  </div>
                  <div>
                    <div className="font-semibold">{envFile.name}</div>
                    <div className="text-xs text-muted-foreground">
                      Updated {new Date(envFile.updated_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link to={`/envfiles/${envFile.id}`}>Edit</Link>
                    </DropdownMenuItem>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem>Delete</DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete env file?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will remove {envFile.name}. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(envFile)}>Delete</AlertDialogAction>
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
