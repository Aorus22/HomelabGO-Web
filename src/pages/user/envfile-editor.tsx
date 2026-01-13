import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Save, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { envFilesApi } from "@/lib/api";

interface EnvFileDetail {
  id: number;
  name: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export default function EnvFileEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [envFile, setEnvFile] = useState<EnvFileDetail | null>(null);
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fetchEnvFile = async () => {
    if (!id) return;
    try {
      const data = await envFilesApi.get(Number(id));
      setEnvFile(data);
      setContent(data.content || "");
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEnvFile();
  }, [id]);

  const hasChanges = useMemo(() => envFile && content !== (envFile.content || ""), [content, envFile]);

  const handleSave = async () => {
    if (!envFile) return;
    setIsSaving(true);
    try {
      await envFilesApi.update(envFile.id, { content });
      await fetchEnvFile();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!envFile) return;
    await envFilesApi.delete(envFile.id);
    navigate("/envfiles", { replace: true });
  };

  if (isLoading || !envFile) {
    return <FullPageLoader label="Loading env file" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={envFile.name}
        description="Format: KEY=value (one per line). Lines starting with # are comments."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {hasChanges ? <Badge variant="secondary">Unsaved</Badge> : null}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2 size-4" />
                  Delete
                </Button>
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
                  <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        }
      />

      <Card>
        <CardContent className="space-y-3 p-4">
          <Textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            className="min-h-[420px] font-mono text-sm"
            placeholder="# Environment Variables\n\nKEY=value\nDATABASE_URL=postgres://..."
          />
          <Button onClick={handleSave} disabled={isSaving || !hasChanges}>
            <Save className="mr-2 size-4" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
