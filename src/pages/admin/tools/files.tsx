import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowUp,
  ClipboardPaste,
  Copy,
  FileText,
  FilePlus,
  Folder,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Scissors,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminApi } from "@/lib/api";

interface FileItem {
  name: string;
  path: string;
  is_dir: boolean;
  size: number;
  mod_time: string;
  owner: string;
  group: string;
  perm: string;
}

type ClipboardState = { action: "cut" | "copy"; file: FileItem };

const formatSize = (bytes: number) => {
  if (!bytes) return "-";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[index]}`;
};

const isWindowsPath = (value: string) => /^[a-zA-Z]:/.test(value) || value.includes("\\");

const joinPath = (base: string, name: string) => {
  if (isWindowsPath(base)) {
    const cleaned = base.replace(/[\\/]+$/, "");
    return `${cleaned}\\${name}`;
  }
  if (base === "/") return `/${name}`;
  return `${base.replace(/\/$/, "")}/${name}`;
};

const getParentPath = (value: string) => {
  if (isWindowsPath(value)) {
    const cleaned = value.replace(/[\\/]+$/, "");
    const parts = cleaned.split(/[\\/]/).filter(Boolean);
    if (parts.length <= 1) {
      return `${parts[0]}\\`;
    }
    return `${parts[0]}\\${parts.slice(1, -1).join("\\")}`;
  }
  const cleaned = value.replace(/\/+$/, "");
  const parts = cleaned.split("/").filter(Boolean);
  if (parts.length <= 1) return "/";
  return `/${parts.slice(0, -1).join("/")}`;
};

export default function AdminFilesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [currentPath, setCurrentPath] = useState(searchParams.get("path") || "/");
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [clipboard, setClipboard] = useState<ClipboardState | null>(null);

  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFileName, setNewFileName] = useState("");

  const [renameTarget, setRenameTarget] = useState<FileItem | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [permTarget, setPermTarget] = useState<FileItem | null>(null);
  const [permValue, setPermValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<FileItem | null>(null);

  const fetchFiles = async (path: string) => {
    setIsLoading(true);
    try {
      const data = await adminApi.listFiles(path);
      setFiles(data.files || []);
      setCurrentPath(data.path || path);
    } catch (error) {
      console.error("Failed to fetch files:", error);
      setFiles([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const path = searchParams.get("path") || "/";
    fetchFiles(path);
  }, [searchParams]);

  const navigateUp = () => {
    if (currentPath === "/" || currentPath.match(/^[a-zA-Z]:\\?$/)) return;
    const parent = getParentPath(currentPath);
    setSearchParams({ path: parent });
  };

  const handleFilePress = (file: FileItem) => {
    if (file.is_dir) {
      setSearchParams({ path: file.path });
    } else {
      navigate(`/admin/tools/editor?path=${encodeURIComponent(file.path)}`);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    const targetPath = joinPath(currentPath, newFolderName.trim());
    try {
      await adminApi.createDirectory(targetPath);
      setNewFolderName("");
      setNewFolderOpen(false);
      fetchFiles(currentPath);
    } catch (error) {
      console.error("Failed to create folder:", error);
    }
  };

  const handleCreateFile = async () => {
    if (!newFileName.trim()) return;
    const targetPath = joinPath(currentPath, newFileName.trim());
    try {
      await adminApi.createFile(targetPath);
      setNewFileName("");
      setNewFileOpen(false);
      fetchFiles(currentPath);
    } catch (error) {
      console.error("Failed to create file:", error);
    }
  };

  const handlePaste = async () => {
    if (!clipboard) return;
    const destination = joinPath(currentPath, clipboard.file.name);
    try {
      if (clipboard.action === "cut") {
        await adminApi.moveFile(clipboard.file.path, destination);
        setClipboard(null);
      } else {
        await adminApi.copyFile(clipboard.file.path, destination);
      }
      fetchFiles(currentPath);
    } catch (error) {
      console.error("Failed to paste item:", error);
    }
  };

  const sortedFiles = useMemo(() => {
    return [...files].sort((a, b) => {
      if (a.is_dir !== b.is_dir) {
        return a.is_dir ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  }, [files]);

  if (isLoading) {
    return <FullPageLoader label="Loading files" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="File Manager"
        description="Browse the host filesystem."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={navigateUp} disabled={currentPath === "/"}>
              <ArrowUp className="mr-2 size-4" />
              Up
            </Button>
            {clipboard ? (
              <Button variant="secondary" onClick={handlePaste}>
                <ClipboardPaste className="mr-2 size-4" />
                Paste
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => setNewFileOpen(true)}>
              <FilePlus className="mr-2 size-4" />
              New File
            </Button>
            <Button variant="secondary" onClick={() => setNewFolderOpen(true)}>
              <FolderPlus className="mr-2 size-4" />
              New Folder
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card/60 px-4 py-2 text-xs">
        <span className="font-mono">{currentPath}</span>
        {clipboard ? (
          <Badge variant="secondary" className="capitalize">
            {clipboard.action} {clipboard.file.name}
          </Badge>
        ) : null}
      </div>

      {files.length === 0 ? (
        <EmptyState title="Empty directory" description="No files found in this folder." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Modified</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Permission</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedFiles.map((file) => (
                <TableRow
                  key={file.path}
                  onDoubleClick={() => handleFilePress(file)}
                  className="cursor-pointer"
                >
                  <TableCell className="py-2">
                    <button type="button" className="flex items-center gap-2 text-left" onClick={() => handleFilePress(file)}>
                      <div className="flex size-8 items-center justify-center rounded-md bg-muted">
                        {file.is_dir ? <Folder className="size-4 text-amber-500" /> : <FileText className="size-4 text-slate-500" />}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-medium">{file.name}</div>
                        <div className="text-xs text-muted-foreground">{file.is_dir ? "Directory" : "File"}</div>
                      </div>
                    </button>
                  </TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">
                    {file.is_dir ? "-" : formatSize(file.size)}
                  </TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">
                    {new Date(file.mod_time).toLocaleString()}
                  </TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">
                    {file.owner ? `${file.owner}${file.group ? `:${file.group}` : ""}` : "-"}
                  </TableCell>
                  <TableCell className="py-2 font-mono text-xs text-muted-foreground">
                    {file.perm || "-"}
                  </TableCell>
                  <TableCell className="py-2 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onDoubleClick={(event) => event.stopPropagation()}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => {
                          setRenameTarget(file);
                          setRenameValue(file.name);
                        }}>
                          <Pencil className="mr-2 size-4" />
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setClipboard({ action: "cut", file });
                        }}>
                          <Scissors className="mr-2 size-4" />
                          Cut
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setClipboard({ action: "copy", file });
                        }}>
                          <Copy className="mr-2 size-4" />
                          Copy
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setPermTarget(file);
                          setPermValue("");
                        }}>
                          <ShieldCheck className="mr-2 size-4" />
                          Edit Permission
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setDeleteTarget(file)} className="text-destructive">
                          <Trash2 className="mr-2 size-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Folder</DialogTitle>
          </DialogHeader>
          <Input
            value={newFolderName}
            onChange={(event) => setNewFolderName(event.target.value)}
            placeholder="Folder name"
          />
          <Button onClick={handleCreateFolder}>Create Folder</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={newFileOpen} onOpenChange={setNewFileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create File</DialogTitle>
          </DialogHeader>
          <Input
            value={newFileName}
            onChange={(event) => setNewFileName(event.target.value)}
            placeholder="File name"
          />
          <Button onClick={handleCreateFile}>Create File</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={!!renameTarget} onOpenChange={() => setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename</DialogTitle>
          </DialogHeader>
          <Input value={renameValue} onChange={(event) => setRenameValue(event.target.value)} placeholder="New name" />
          <Button
            onClick={async () => {
              if (!renameTarget || !renameValue.trim()) return;
              try {
                const parent = getParentPath(renameTarget.path);
                const nextPath = joinPath(parent, renameValue.trim());
                await adminApi.renameFile(renameTarget.path, nextPath);
                setRenameTarget(null);
                fetchFiles(currentPath);
              } catch (error) {
                console.error("Failed to rename item:", error);
              }
            }}
          >
            Save
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={!!permTarget} onOpenChange={() => setPermTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Permission</DialogTitle>
          </DialogHeader>
          <Input
            value={permValue}
            onChange={(event) => setPermValue(event.target.value)}
            placeholder="e.g. 755"
          />
          <Button
            onClick={async () => {
              if (!permTarget || !permValue.trim()) return;
              try {
                await adminApi.chmodFile(permTarget.path, permValue.trim());
                setPermTarget(null);
                setPermValue("");
                fetchFiles(currentPath);
              } catch (error) {
                console.error("Failed to update permission:", error);
              }
            }}
          >
            Update Permission
          </Button>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete file?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove {deleteTarget?.name}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleteTarget) return;
                try {
                  await adminApi.deleteFile(deleteTarget.path);
                  setDeleteTarget(null);
                  fetchFiles(currentPath);
                } catch (error) {
                  console.error("Failed to delete item:", error);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
