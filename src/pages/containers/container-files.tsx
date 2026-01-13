import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowUp, File, FilePlus, Folder, FolderPlus, MoreVertical, Upload } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { containerFilesApi } from "@/lib/api";

interface FileItem {
  name: string;
  path: string;
  is_dir: boolean;
  is_symlink: boolean;
  size: number;
  mode: string;
  mod_time: string;
}

export default function ContainerFilesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState(searchParams.get("path") || "/");

  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [newDirName, setNewDirName] = useState("");
  const [createFileOpen, setCreateFileOpen] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameItem, setRenameItem] = useState<FileItem | null>(null);
  const [renameName, setRenameName] = useState("");
  const [copyMoveOpen, setCopyMoveOpen] = useState(false);
  const [copyMoveMode, setCopyMoveMode] = useState<"copy" | "move">("copy");
  const [copyMoveItem, setCopyMoveItem] = useState<FileItem | null>(null);
  const [copyMoveDestination, setCopyMoveDestination] = useState("");

  const fetchFiles = async (path: string) => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await containerFilesApi.list(id, path);
      const sorted = (data || []).sort((a, b) => {
        if (a.is_dir === b.is_dir) {
          return a.name.localeCompare(b.name);
        }
        return a.is_dir ? -1 : 1;
      });
      setFiles(sorted);
      setCurrentPath(path);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const path = searchParams.get("path") || "/";
    fetchFiles(path);
  }, [searchParams, id]);

  const goUp = () => {
    if (currentPath === "/") return;
    const parts = currentPath.split("/").filter(Boolean);
    parts.pop();
    const next = parts.length ? `/${parts.join("/")}` : "/";
    setSearchParams({ path: next });
  };

  const handleNavigate = (item: FileItem) => {
    if (item.is_dir) {
      const newPath = currentPath === "/" ? `/${item.name}` : `${currentPath}/${item.name}`;
      setSearchParams({ path: newPath });
    } else {
      navigate(`/containers/${id}/files/edit?path=${encodeURIComponent(item.path)}`);
    }
  };

  const handleUpload = async (file: File) => {
    if (!id) return;
    await containerFilesApi.upload(id, currentPath, file);
    fetchFiles(currentPath);
  };

  const handleCreateFolder = async () => {
    if (!id || !newDirName.trim()) return;
    const newPath = currentPath === "/" ? `/${newDirName}` : `${currentPath}/${newDirName}`;
    await containerFilesApi.mkdir(id, newPath);
    setCreateFolderOpen(false);
    setNewDirName("");
    fetchFiles(currentPath);
  };

  const handleCreateFile = async () => {
    if (!id || !newFileName.trim()) return;
    const filePath = currentPath === "/" ? `/${newFileName}` : `${currentPath}/${newFileName}`;
    await containerFilesApi.saveContent(id, filePath, "");
    setCreateFileOpen(false);
    setNewFileName("");
    fetchFiles(currentPath);
  };

  const handleRename = async () => {
    if (!id || !renameItem || !renameName.trim()) return;
    const oldPath = renameItem.path;
    const basePath = oldPath.substring(0, oldPath.lastIndexOf("/"));
    const newPath = basePath ? `${basePath}/${renameName}` : `/${renameName}`;
    await containerFilesApi.rename(id, oldPath, newPath);
    setRenameOpen(false);
    setRenameItem(null);
    fetchFiles(currentPath);
  };

  const handleCopyMove = async () => {
    if (!id || !copyMoveItem || !copyMoveDestination.trim()) return;
    const destination = copyMoveDestination.endsWith("/")
      ? `${copyMoveDestination}${copyMoveItem.name}`
      : `${copyMoveDestination}/${copyMoveItem.name}`;

    if (copyMoveMode === "copy") {
      await containerFilesApi.copy(id, copyMoveItem.path, destination);
    } else {
      await containerFilesApi.move(id, copyMoveItem.path, destination);
    }
    setCopyMoveOpen(false);
    setCopyMoveItem(null);
    fetchFiles(currentPath);
  };

  const sortedFiles = useMemo(() => files, [files]);

  if (isLoading) {
    return <FullPageLoader label="Loading files" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Container Files"
        description={`Browsing ${currentPath}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={goUp} disabled={currentPath === "/"}>
              <ArrowUp className="mr-2 size-4" />
              Up
            </Button>
            <Dialog open={createFileOpen} onOpenChange={setCreateFileOpen}>
              <DialogTrigger asChild>
                <Button variant="secondary">
                  <FilePlus className="mr-2 size-4" />
                  New File
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New File</DialogTitle>
                </DialogHeader>
                <Input value={newFileName} onChange={(event) => setNewFileName(event.target.value)} placeholder="config.yml" />
                <Button onClick={handleCreateFile} disabled={!newFileName.trim()}>
                  Create
                </Button>
              </DialogContent>
            </Dialog>
            <Dialog open={createFolderOpen} onOpenChange={setCreateFolderOpen}>
              <DialogTrigger asChild>
                <Button variant="secondary">
                  <FolderPlus className="mr-2 size-4" />
                  New Folder
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New Folder</DialogTitle>
                </DialogHeader>
                <Input value={newDirName} onChange={(event) => setNewDirName(event.target.value)} placeholder="logs" />
                <Button onClick={handleCreateFolder} disabled={!newDirName.trim()}>
                  Create
                </Button>
              </DialogContent>
            </Dialog>
            <label className="inline-flex cursor-pointer">
              <input
                type="file"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    handleUpload(file);
                  }
                }}
              />
              <span className="inline-flex items-center rounded-md border border-border bg-secondary px-3 py-2 text-sm">
                <Upload className="mr-2 size-4" />
                Upload
              </span>
            </label>
          </div>
        }
      />

      {sortedFiles.length === 0 ? (
        <EmptyState title="Empty directory" description="This folder has no files yet." />
      ) : (
        <div className="grid gap-3">
          {sortedFiles.map((item) => (
            <Card key={item.path} className="border-border/70">
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <button type="button" className="flex flex-1 items-center gap-3 text-left" onClick={() => handleNavigate(item)}>
                  <div className="flex size-9 items-center justify-center rounded-lg bg-muted">
                    {item.is_dir ? <Folder className="size-4" /> : <File className="size-4" />}
                  </div>
                  <div>
                    <div className="font-medium">{item.name}</div>
                    {!item.is_dir ? (
                      <div className="text-xs text-muted-foreground">{(item.size / 1024).toFixed(1)} KB</div>
                    ) : null}
                  </div>
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => {
                        setRenameItem(item);
                        setRenameName(item.name);
                        setRenameOpen(true);
                      }}
                    >
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setCopyMoveItem(item);
                        setCopyMoveMode("copy");
                        setCopyMoveDestination(currentPath);
                        setCopyMoveOpen(true);
                      }}
                    >
                      Copy
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setCopyMoveItem(item);
                        setCopyMoveMode("move");
                        setCopyMoveDestination(currentPath);
                        setCopyMoveOpen(true);
                      }}
                    >
                      Move
                    </DropdownMenuItem>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem>Delete</DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {item.name}?</AlertDialogTitle>
                          <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() =>
                              containerFilesApi.delete(id || "", item.path).then(() => fetchFiles(currentPath))
                            }
                          >
                            Delete
                          </AlertDialogAction>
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

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename</DialogTitle>
          </DialogHeader>
          <Input value={renameName} onChange={(event) => setRenameName(event.target.value)} />
          <Button onClick={handleRename} disabled={!renameName.trim()}>
            Rename
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={copyMoveOpen} onOpenChange={setCopyMoveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{copyMoveMode === "copy" ? "Copy" : "Move"} {copyMoveItem?.name}</DialogTitle>
          </DialogHeader>
          <Input
            value={copyMoveDestination}
            onChange={(event) => setCopyMoveDestination(event.target.value)}
            placeholder="/destination/path"
          />
          <Button onClick={handleCopyMove} disabled={!copyMoveDestination.trim()}>
            {copyMoveMode === "copy" ? "Copy" : "Move"} Here
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
