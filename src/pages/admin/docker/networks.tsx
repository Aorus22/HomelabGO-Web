import { useEffect, useState } from "react";
import { Network } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { adminApi } from "@/lib/api";

export default function AdminDockerNetworksPage() {
  type DockerNetwork = Awaited<ReturnType<typeof adminApi.listDockerNetworks>>[number];

  const [data, setData] = useState<DockerNetwork[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const res = await adminApi.listDockerNetworks();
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
    return <FullPageLoader label="Loading networks" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Docker Networks" description="Network configuration details." />

      {data.length === 0 ? (
        <EmptyState title="No networks found" description="Docker has no networks." />
      ) : (
        <div className="grid gap-4">
          {data.map((item) => (
            <Card key={item.id} className="border-border/70">
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold">{item.name}</div>
                    <div className="text-xs text-muted-foreground">Driver: {item.driver}</div>
                  </div>
                  <Badge variant={item.is_managed ? "default" : "secondary"}>
                    {item.is_managed ? "Managed" : "External"}
                  </Badge>
                </div>
                {item.project_name ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Network className="size-3" />
                    Project: {item.project_name}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
