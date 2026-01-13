import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronRight, Container } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { adminApi } from "@/lib/api";

interface ContainerItem {
  id: string;
  name: string;
  image: string;
  status: string;
  state: string;
}

export default function AdminUserDeploymentContainersPage() {
  const { id, did } = useParams();
  const userId = Number(id || 0);
  const deploymentId = Number(did || 0);

  const [containers, setContainers] = useState<ContainerItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchContainers = async () => {
    try {
      const data = await adminApi.getDeploymentContainers(userId, deploymentId);
      setContainers(data);
    } catch (error) {
      console.error("Failed to fetch containers:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchContainers();
  }, [userId, deploymentId]);

  if (isLoading) {
    return <FullPageLoader label="Loading containers" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Deployment Containers" description={`${containers.length} containers`} />

      {containers.length === 0 ? (
        <EmptyState title="No containers" description="This deployment has no containers." />
      ) : (
        <div className="grid gap-4">
          {containers.map((container) => (
            <Card key={container.id} className="border-border/70">
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Container className="size-4" />
                  </div>
                  <div>
                    <div className="font-semibold">{container.name}</div>
                    <div className="text-xs text-muted-foreground">{container.image}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="capitalize">{container.state}</Badge>
                  <Button variant="secondary" size="sm" asChild>
                    <Link to={`/containers/${container.id}`}>
                      Open
                      <ChevronRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
