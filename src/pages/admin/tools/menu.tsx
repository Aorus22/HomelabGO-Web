import { Link } from "react-router-dom";
import {
  Activity,
  Cable,
  ChevronRight,
  Cloud,
  Cpu,
  Folder,
  Gauge,
  Gavel,
  Power,
  Terminal,
  Timer,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";

const tools = [
  {
    id: "processes",
    name: "Process Manager",
    description: "Monitor and kill processes",
    icon: Activity,
    color: "text-rose-500 bg-rose-500/10",
    to: "/admin/tools/processes",
  },
  {
    id: "speedtest",
    name: "Speedtest",
    description: "Test internet connection speed",
    icon: Gauge,
    color: "text-blue-500 bg-blue-500/10",
    to: "/admin/tools/speedtest",
  },
  {
    id: "terminal",
    name: "Host Terminal",
    description: "Access backend host terminal",
    icon: Terminal,
    color: "text-emerald-500 bg-emerald-500/10",
    to: "/admin/tools/terminal",
  },
  {
    id: "files",
    name: "File Manager",
    description: "Browse host filesystem",
    icon: Folder,
    color: "text-amber-500 bg-amber-500/10",
    to: "/admin/tools/files",
  },
  {
    id: "cron",
    name: "Cron Manager",
    description: "Edit scheduled tasks",
    icon: Timer,
    color: "text-orange-500 bg-orange-500/10",
    to: "/admin/tools/cron-manager",
  },
  {
    id: "services",
    name: "System Services",
    description: "Manage systemd services",
    icon: Power,
    color: "text-indigo-500 bg-indigo-500/10",
    to: "/admin/tools/services",
  },
  {
    id: "ports",
    name: "Port Manager",
    description: "View open ports",
    icon: Cable,
    color: "text-fuchsia-500 bg-fuchsia-500/10",
    to: "/admin/tools/ports",
  },
  {
    id: "network-interfaces",
    name: "Network Interfaces",
    description: "View IP addresses",
    icon: Cpu,
    color: "text-teal-500 bg-teal-500/10",
    to: "/admin/tools/network-interfaces",
  },
  {
    id: "firewall",
    name: "Firewall Manager",
    description: "Manage UFW rules",
    icon: Gavel,
    color: "text-slate-500 bg-slate-500/10",
    to: "/admin/tools/firewall",
  },
  {
    id: "rclone",
    name: "Rclone Manager",
    description: "Cloud storage mounts",
    icon: Cloud,
    color: "text-cyan-500 bg-cyan-500/10",
    to: "/admin/tools/rclone",
  },
];

export default function AdminToolsMenuPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Admin Tools" description="System utilities and maintenance." />
      <div className="grid gap-4 md:grid-cols-2">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Card key={tool.id} className="border-border/70">
              <CardContent className="flex items-center justify-between gap-4 p-5">
                <div className="flex items-center gap-3">
                  <div className={`flex size-12 items-center justify-center rounded-xl ${tool.color}`}>
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <div className="font-semibold">{tool.name}</div>
                    <div className="text-xs text-muted-foreground">{tool.description}</div>
                  </div>
                </div>
                <Link to={tool.to} className="text-muted-foreground hover:text-foreground">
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
