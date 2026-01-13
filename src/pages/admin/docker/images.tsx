import { useEffect, useState } from "react";
import { Image } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { adminApi } from "@/lib/api";

export default function AdminDockerImagesPage() {
  type DockerImage = Awaited<ReturnType<typeof adminApi.listDockerImages>>[number];

  const [data, setData] = useState<DockerImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const res = await adminApi.listDockerImages();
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

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  if (isLoading) {
    return <FullPageLoader label="Loading images" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Docker Images" description="Image inventory and sizes." />

      {data.length === 0 ? (
        <EmptyState title="No images found" description="Docker has no images yet." />
      ) : (
        <div className="grid gap-4">
          {data.map((item) => (
            <Card key={item.id} className="border-border/70">
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    {(item.tags && item.tags.length > 0 ? item.tags : ["<none>:<none>"]).map((tag: string) => (
                      <div key={tag} className="font-semibold">{tag}</div>
                    ))}
                    <div className="text-xs text-muted-foreground">{item.id}</div>
                  </div>
                  <Badge variant={item.is_managed ? "default" : "secondary"}>
                    {item.is_managed ? "Managed" : "External"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Image className="size-3" />
                  {formatBytes(item.size)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
