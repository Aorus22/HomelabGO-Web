import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Rocket } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { deploymentsApi, containersApi } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Deployment {
  id: number;
  project_name: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface ContainerItem {
  id: string;
  name: string;
  state: string;
  project_name: string;
  service_name: string;
}

const statusClasses: Record<string, string> = {
  running: "bg-green-500/10 text-green-600 border-green-500/30",
  failed: "bg-red-500/10 text-red-600 border-red-500/30",
  deploying: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30",
  pending: "bg-slate-500/10 text-slate-600 border-slate-500/30",
};

const containerDotClasses: Record<string, string> = {
  running: "bg-green-500",
  exited: "bg-red-500",
  restarting: "bg-yellow-500",
};

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [containers, setContainers] = useState<ContainerItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [depData, containerData] = await Promise.all([
        deploymentsApi.list(),
        containersApi.list(),
      ]);
      setDeployments(depData);
      setContainers(containerData);
    } catch (error) {
      console.error("Failed to fetch deployments:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const containersByProject = useMemo(() => {
    return containers.reduce<Record<string, ContainerItem[]>>((acc, item) => {
      if (!acc[item.project_name]) {
        acc[item.project_name] = [];
      }
      acc[item.project_name].push(item);
      return acc;
    }, {});
  }, [containers]);

  if (isLoading) {
    return <FullPageLoader label="Loading deployments" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deployments"
        description="Create deployments with Docker Compose YAML."
        actions={
          <Button asChild>
            <Link to="/deployments/new">
              <Plus className="mr-2 size-4" />
              New Deployment
            </Link>
          </Button>
        }
      />

      {deployments.length === 0 ? (
        <EmptyState
          title="No deployments"
          description="Create a deployment with Docker Compose YAML."
        />
      ) : (
        <div className="grid gap-4">
          {deployments.map((deployment) => {
            const projectContainers = containersByProject[deployment.project_name] || [];
            const statusClass = statusClasses[deployment.status] || statusClasses.pending;

            return (
              <Card key={deployment.id} className="border-border/70">
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Rocket className="size-5" />
                      </div>
                      <div>
                        <div className="text-lg font-semibold">{deployment.project_name}</div>
                        <div className="text-xs text-muted-foreground">
                          Updated {new Date(deployment.updated_at).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={cn("capitalize", statusClass)}>
                        {deployment.status}
                      </Badge>
                      <Button variant="secondary" asChild>
                        <Link to={`/deployments/${deployment.id}`}>View</Link>
                      </Button>
                    </div>
                  </div>

                  {projectContainers.length > 0 ? (
                    <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                      {projectContainers.map((container) => (
                        <div
                          key={container.id}
                          className="flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs"
                        >
                          <span
                            className={cn("size-2 rounded-full", containerDotClasses[container.state] || "bg-slate-400")}
                          />
                          <span className="text-muted-foreground">{container.service_name}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
