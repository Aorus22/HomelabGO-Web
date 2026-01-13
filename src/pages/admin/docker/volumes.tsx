import { useEffect, useState } from "react";
import { HardDrive } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { adminApi } from "@/lib/api";

export default function AdminDockerVolumesPage() {
  type DockerVolume = Awaited<ReturnType<typeof adminApi.listDockerVolumes>>[number];

  const [data, setData] = useState<DockerVolume[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const res = await adminApi.listDockerVolumes();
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
    return <FullPageLoader label="Loading volumes" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Docker Volumes" description="Storage volumes and mountpoints." />

      {data.length === 0 ? (
        <EmptyState title="No volumes found" description="Docker has no volumes." />
      ) : (
        <div className="grid gap-4">
          {data.map((item) => (
            <Card key={item.name} className="border-border/70">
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
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <HardDrive className="size-3" />
                  {item.mountpoint}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
