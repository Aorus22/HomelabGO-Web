import { useEffect, useMemo, useState } from "react";
import { Cable } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminApi } from "@/lib/api";

interface PortItem {
  protocol: string;
  port: string;
  address: string;
  process: string;
  pid: string;
}

export default function AdminPortsPage() {
  const [ports, setPorts] = useState<PortItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.listPorts();
      const sorted = (res || []).sort((a, b) => Number(a.port) - Number(b.port));
      setPorts(sorted);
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
    const protocols = new Set(ports.map((item) => item.protocol));
    return {
      total: ports.length,
      protocols: Array.from(protocols),
    };
  }, [ports]);

  if (isLoading) {
    return <FullPageLoader label="Loading ports" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Port Manager" description="Open ports and listening processes." />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Listening Ports</div>
            <div className="text-2xl font-semibold">{summary.total}</div>
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardContent className="space-y-2 py-4">
            <div className="text-xs text-muted-foreground">Protocols</div>
            <div className="flex flex-wrap gap-2">
              {summary.protocols.length === 0 ? (
                <Badge variant="secondary">None</Badge>
              ) : (
                summary.protocols.map((protocol) => (
                  <Badge key={protocol} variant="secondary">
                    {protocol.toUpperCase()}
                  </Badge>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {ports.length === 0 ? (
        <EmptyState title="No open ports" description="No listening ports reported." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Protocol</TableHead>
                <TableHead>Port</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Process</TableHead>
                <TableHead>PID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ports.map((item) => (
                <TableRow key={`${item.address}-${item.port}-${item.protocol}`}>
                  <TableCell className="py-2">
                    <Badge variant="secondary">{item.protocol.toUpperCase()}</Badge>
                  </TableCell>
                  <TableCell className="py-2 font-semibold">{item.port}</TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">{item.address}</TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">{item.process}</TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">{item.pid}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="text-xs text-muted-foreground">
        <Cable className="mr-2 inline size-3" />
        Ports are listed with protocol, address, and owning process.
      </div>
    </div>
  );
}
