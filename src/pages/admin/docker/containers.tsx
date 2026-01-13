import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Boxes } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { adminApi } from "@/lib/api";

export default function AdminDockerContainersPage() {
  type DockerContainer = Awaited<ReturnType<typeof adminApi.listDockerContainers>>[number];

  const [data, setData] = useState<DockerContainer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const res = await adminApi.listDockerContainers();
      setData(res);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (isLoading) {
    return <FullPageLoader label="Loading containers" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Docker Containers" description="System-wide container inventory." />

      {data.length === 0 ? (
        <EmptyState title="No containers found" description="Docker has no containers." />
      ) : (
        <div className="grid gap-4">
          {data.map((item) => (
            <Card key={item.id} className="border-border/70">
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Boxes className="size-4" />
                  </div>
                  <div>
                    <div className="font-semibold">{item.name}</div>
                    <div className="text-xs text-muted-foreground">{item.image}</div>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs">
                      <Badge variant="outline" className="capitalize">{item.state}</Badge>
                      {item.project_name ? <Badge variant="secondary">{item.project_name}</Badge> : null}
                      <Badge variant={item.is_managed ? "default" : "secondary"}>
                        {item.is_managed ? "Managed" : "External"}
                      </Badge>
                    </div>
                  </div>
                </div>
                <Button variant="secondary" size="sm" asChild>
                  <Link to={`/containers/${item.id}`}>Open</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
