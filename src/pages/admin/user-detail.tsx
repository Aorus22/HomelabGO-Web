import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Boxes, ChevronRight, FileText, HardDrive } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { adminApi } from "@/lib/api";

interface Deployment {
  id: number;
  project_name: string;
  status: string;
  container_count: number;
  created_at: string;
}

interface Volume {
  id: number;
  name: string;
  volume_name: string;
  created_at: string;
}

interface EnvFile {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export default function AdminUserDetailPage() {
  const { id } = useParams();
  const userId = Number(id || 0);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [volumes, setVolumes] = useState<Volume[]>([]);
  const [envFiles, setEnvFiles] = useState<EnvFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [deploymentsData, volumesData, envFilesData] = await Promise.all([
        adminApi.getUserDeployments(userId),
        adminApi.getUserVolumes(userId),
        adminApi.getUserEnvFiles(userId),
      ]);
      setDeployments(deploymentsData);
      setVolumes(volumesData);
      setEnvFiles(envFilesData);
    } catch (error) {
      console.error("Failed to fetch user data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [userId]);

  if (isLoading) {
    return <FullPageLoader label="Loading user" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title={`User ${userId}`} description="User resources overview." />

      <Tabs defaultValue="deployments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="deployments">Deployments ({deployments.length})</TabsTrigger>
          <TabsTrigger value="volumes">Volumes ({volumes.length})</TabsTrigger>
          <TabsTrigger value="envfiles">Env Files ({envFiles.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="deployments" className="space-y-3">
          {deployments.length === 0 ? (
            <EmptyState title="No deployments" description="This user has no deployments yet." />
          ) : (
            deployments.map((deployment) => (
              <Card key={deployment.id} className="border-border/70">
                <CardContent className="flex items-center justify-between gap-4 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Boxes className="size-4" />
                    </div>
                    <div>
                      <div className="font-semibold">{deployment.project_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {deployment.container_count} containers
                      </div>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" asChild>
                    <Link to={`/admin/users/${userId}/deployments/${deployment.id}`}>
                      View
                      <ChevronRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="volumes" className="space-y-3">
          {volumes.length === 0 ? (
            <EmptyState title="No volumes" description="This user has no volumes." />
          ) : (
            volumes.map((volume) => (
              <Card key={volume.id} className="border-border/70">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <HardDrive className="size-4" />
                  </div>
                  <div>
                    <div className="font-semibold">{volume.name}</div>
                    <div className="text-xs text-muted-foreground">{volume.volume_name}</div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="envfiles" className="space-y-3">
          {envFiles.length === 0 ? (
            <EmptyState title="No env files" description="This user has no env files." />
          ) : (
            envFiles.map((envFile) => (
              <Card key={envFile.id} className="border-border/70">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="size-4" />
                  </div>
                  <div>
                    <div className="font-semibold">{envFile.name}</div>
                    <div className="text-xs text-muted-foreground">Content hidden for security</div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
