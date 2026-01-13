import { useEffect, useMemo, useState } from "react";
import { EthernetPort } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminApi } from "@/lib/api";

interface NetworkItem {
  name: string;
  mac: string;
  ips: string[];
  flags: string;
  mtu: number;
}

export default function AdminNetworkInterfacesPage() {
  const [networks, setNetworks] = useState<NetworkItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.listNetworks();
      setNetworks(res || []);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const summary = useMemo(() => {
    const up = networks.filter((item) => item.flags.includes("up")).length;
    return { total: networks.length, up };
  }, [networks]);

  if (isLoading) {
    return <FullPageLoader label="Loading network interfaces" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Network Interfaces" description="IP addresses and interface status." />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Total Interfaces</div>
            <div className="text-2xl font-semibold">{summary.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Up</div>
            <div className="text-2xl font-semibold">{summary.up}</div>
          </CardContent>
        </Card>
      </div>

      {networks.length === 0 ? (
        <EmptyState title="No interfaces" description="No network interfaces reported." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Interface</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>IP Addresses</TableHead>
                <TableHead>MAC</TableHead>
                <TableHead>MTU</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {networks.map((item) => {
                const isUp = item.flags.includes("up");
                return (
                  <TableRow key={item.name}>
                    <TableCell className="py-2">
                      <div className="flex items-center gap-2">
                        <EthernetPort className="size-4 text-muted-foreground" />
                        <span className="font-semibold">{item.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant={isUp ? "default" : "secondary"}>{isUp ? "UP" : "DOWN"}</Badge>
                    </TableCell>
                    <TableCell className="py-2">
                      {(item.ips || []).length > 0 ? (
                        <div className="space-y-1">
                          {item.ips.map((ip) => (
                            <div key={ip} className="font-mono text-xs text-muted-foreground">
                              {ip}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground">No IP Address</div>
                      )}
                    </TableCell>
                    <TableCell className="py-2 text-xs text-muted-foreground">{item.mac}</TableCell>
                    <TableCell className="py-2 text-xs text-muted-foreground">{item.mtu}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
