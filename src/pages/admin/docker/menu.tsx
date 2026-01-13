import { Link } from "react-router-dom";
import { Boxes, HardDrive, Layers, Network, ChevronRight } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";

const items = [
  {
    id: "containers",
    name: "Containers",
    description: "Manage system containers",
    icon: Boxes,
    color: "text-blue-500",
    to: "/admin/docker/containers",
  },
  {
    id: "images",
    name: "Images",
    description: "Docker images and sizes",
    icon: Layers,
    color: "text-violet-500",
    to: "/admin/docker/images",
  },
  {
    id: "networks",
    name: "Networks",
    description: "Network configurations",
    icon: Network,
    color: "text-amber-500",
    to: "/admin/docker/networks",
  },
  {
    id: "volumes",
    name: "Volumes",
    description: "Storage volumes",
    icon: HardDrive,
    color: "text-emerald-500",
    to: "/admin/docker/volumes",
  },
];

export default function AdminDockerMenuPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Docker Management" description="Inspect containers, images, networks, and volumes." />
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.id} className="border-border/70">
              <CardContent className="flex items-center justify-between gap-4 p-5">
                <div className="flex items-center gap-3">
                  <div className={`flex size-12 items-center justify-center rounded-xl bg-muted ${item.color}`}>
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <div className="font-semibold">{item.name}</div>
                    <div className="text-xs text-muted-foreground">{item.description}</div>
                  </div>
                </div>
                <Link to={item.to} className="text-muted-foreground hover:text-foreground">
                  <ChevronRight className="size-5" />
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
