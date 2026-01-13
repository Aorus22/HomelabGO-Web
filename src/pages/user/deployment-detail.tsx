import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Pencil, Play, Rocket, Square, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { deploymentsApi, containersApi, envFilesApi } from "@/lib/api";
import { cn } from "@/lib/utils";

interface DeploymentDetail {
  id: number;
  project_name: string;
  raw_yaml: string;
  status: string;
  env_files: Array<{ id: number; name: string }>;
  created_at: string;
  updated_at: string;
}

interface ContainerItem {
  id: string;
  name: string;
  image: string;
  status: string;
  state: string;
  project_name: string;
  service_name: string;
}

interface EnvFileContent {
  id: number;
  name: string;
  content: string;
}

const statusClasses: Record<string, string> = {
  running: "bg-green-500/10 text-green-600 border-green-500/30",
  stopped: "bg-red-500/10 text-red-600 border-red-500/30",
  deploying: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  failed: "bg-red-500/10 text-red-600 border-red-500/30",
  pending: "bg-slate-500/10 text-slate-600 border-slate-500/30",
};

export default function DeploymentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [deployment, setDeployment] = useState<DeploymentDetail | null>(null);
  const [containers, setContainers] = useState<ContainerItem[]>([]);
  const [envFiles, setEnvFiles] = useState<EnvFileContent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchData = async () => {
    if (!id) return;
    try {
      const depId = Number(id);
      const [depData, allContainers] = await Promise.all([
        deploymentsApi.get(depId),
        containersApi.list(),
      ]);
      setDeployment(depData);
      setContainers(allContainers.filter((container) => container.project_name === depData.project_name));

      if (depData.env_files?.length) {
        const contents = await Promise.all(depData.env_files.map((file) => envFilesApi.get(file.id)));
        setEnvFiles(contents);
      } else {
        setEnvFiles([]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
      setActionLoading(null);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleAction = async (action: "deploy" | "stop" | "start") => {
    if (!deployment) return;
    setActionLoading(action);
    try {
      if (action === "deploy") {
        await deploymentsApi.deploy(deployment.id);
      }
      if (action === "stop") {
        await deploymentsApi.stop(deployment.id);
      }
      if (action === "start") {
        await deploymentsApi.start(deployment.id);
      }
      await fetchData();
    } catch (error) {
      console.error(error);
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!deployment) return;
    setActionLoading("delete");
    try {
      await deploymentsApi.delete(deployment.id);
      navigate("/deployments", { replace: true });
    } catch (error) {
      console.error(error);
      setActionLoading(null);
    }
  };

  const statusClass = deployment ? statusClasses[deployment.status] || statusClasses.pending : statusClasses.pending;

  const isRunning = deployment?.status === "running";
  const isStopped = ["stopped", "exited", "created", "failed"].includes(deployment?.status || "");
  const isPending = deployment?.status === "pending";

  if (isLoading || !deployment) {
    return <FullPageLoader label="Loading deployment" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={deployment.project_name}
        description={`Updated ${new Date(deployment.updated_at).toLocaleString()}`}
        actions={
          <Button variant="secondary" asChild>
            <Link to="/deployments">Back</Link>
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Status</CardTitle>
          <Badge variant="outline" className={cn("capitalize", statusClass)}>
            {deployment.status}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          {isRunning ? (
            <Button
              variant="destructive"
              className="w-full"
              onClick={() => handleAction("stop")}
              disabled={actionLoading !== null}
            >
              <Square className="mr-2 size-4" />
              {actionLoading === "stop" ? "Stopping..." : "Stop"}
            </Button>
          ) : null}

          {isStopped ? (
            <div className="grid gap-3 md:grid-cols-2">
              <Button
                className="w-full"
                onClick={() => handleAction("start")}
                disabled={actionLoading !== null}
              >
                <Play className="mr-2 size-4" />
                {actionLoading === "start" ? "Starting..." : "Start"}
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="w-full">
                    <Trash2 className="mr-2 size-4" />
                    Remove
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remove deployment?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will delete the project configuration and containers.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>Remove</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ) : null}

          {isPending ? (
            <Button className="w-full" onClick={() => handleAction("deploy")} disabled={actionLoading !== null}>
              <Rocket className="mr-2 size-4" />
              {actionLoading === "deploy" ? "Deploying..." : "Deploy"}
            </Button>
          ) : null}

          {!isRunning ? (
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => navigate(`/deployments/new?mode=edit&id=${deployment.id}`)}
            >
              <Pencil className="mr-2 size-4" />
              Edit Configuration
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Containers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {containers.length === 0 ? (
            <EmptyState title="No running containers" description="Deploy the stack to create containers." />
          ) : (
            containers.map((container) => (
              <Card key={container.id} className="border-border/60">
                <CardContent className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <div className="text-sm font-semibold">{container.name}</div>
                    <div className="text-xs text-muted-foreground">{container.image}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {container.state}
                    </Badge>
                    <Button size="sm" variant="secondary" asChild>
                      <Link to={`/containers/${container.id}`}>Open</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>

      {envFiles.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Environment Files</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {envFiles.map((file) => (
              <Card key={file.id} className="border-border/60">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-sm">{file.name}</CardTitle>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/envfiles/${file.id}`}>Edit</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <pre className="max-h-28 overflow-auto rounded-lg bg-black/90 p-3 text-xs text-emerald-200">
                    {file.content || "# Empty"}
                  </pre>
                </CardContent>
              </Card>
            ))}
            <p className="text-xs text-muted-foreground">Env files will be applied on the next deploy or recreate.</p>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Configuration (YAML)</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-200">
            {deployment.raw_yaml}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
