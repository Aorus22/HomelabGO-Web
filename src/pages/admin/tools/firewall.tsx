import { useEffect, useMemo, useState } from "react";
import { Shield, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminApi } from "@/lib/api";

interface FirewallRule {
  index: string;
  to: string;
  action: string;
  from: string;
}

export default function AdminFirewallPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState("inactive");
  const [rules, setRules] = useState<FirewallRule[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [newPort, setNewPort] = useState("");
  const [newProto, setNewProto] = useState("tcp");
  const [newAction, setNewAction] = useState("allow");
  const [isSaving, setIsSaving] = useState(false);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getFirewall();
      setStatus(res.status);
      setRules(res.rules || []);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggle = async (value: boolean) => {
    await adminApi.toggleFirewall(value);
    fetchData();
  };

  const handleAddRule = async () => {
    if (!newPort.trim()) return;
    setIsSaving(true);
    try {
      await adminApi.addFirewallRule(newPort, newProto, newAction);
      setModalOpen(false);
      setNewPort("");
      fetchData();
    } finally {
      setIsSaving(false);
    }
  };

  const summary = useMemo(() => {
    const allowCount = rules.filter((rule) => rule.action.includes("ALLOW")).length;
    return { allowCount, total: rules.length };
  }, [rules]);

  if (isLoading) {
    return <FullPageLoader label="Loading firewall" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Firewall Manager"
        description="Manage UFW rules and status."
        actions={
          <Dialog open={modalOpen} onOpenChange={setModalOpen}>
            <DialogTrigger asChild>
              <Button>
                <Shield className="mr-2 size-4" />
                Add Rule
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Firewall Rule</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <Input
                  value={newPort}
                  onChange={(event) => setNewPort(event.target.value)}
                  placeholder="Port (e.g. 8080 or ssh)"
                />
                <div className="grid gap-3 md:grid-cols-2">
                  <Select value={newProto} onValueChange={setNewProto}>
                    <SelectTrigger>
                      <SelectValue placeholder="Protocol" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tcp">TCP</SelectItem>
                      <SelectItem value="udp">UDP</SelectItem>
                      <SelectItem value="any">Any</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={newAction} onValueChange={setNewAction}>
                    <SelectTrigger>
                      <SelectValue placeholder="Action" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="allow">Allow</SelectItem>
                      <SelectItem value="deny">Deny</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleAddRule} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Add Rule"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between py-4">
            <div>
              <div className="text-xs text-muted-foreground">UFW Status</div>
              <div className="text-lg font-semibold">{status.toUpperCase()}</div>
            </div>
            <Switch checked={status === "active"} onCheckedChange={handleToggle} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Allow Rules</div>
            <div className="text-2xl font-semibold">{summary.allowCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Total Rules</div>
            <div className="text-2xl font-semibold">{summary.total}</div>
          </CardContent>
        </Card>
      </div>

      {rules.length === 0 ? (
        <EmptyState title="No rules" description="No firewall rules configured." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Port / Service</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>From</TableHead>
                <TableHead className="text-right">Manage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.map((rule) => (
                <TableRow key={`${rule.index}-${rule.to}`}>
                  <TableCell className="py-2">
                    <Badge variant="secondary">#{rule.index}</Badge>
                  </TableCell>
                  <TableCell className="py-2 font-semibold">{rule.to}</TableCell>
                  <TableCell className="py-2">
                    <Badge variant={rule.action.includes("ALLOW") ? "default" : "secondary"}>
                      {rule.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">{rule.from}</TableCell>
                  <TableCell className="py-2 text-right">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <Trash2 className="size-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete rule?</AlertDialogTitle>
                          <AlertDialogDescription>Remove firewall rule #{rule.index}.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => adminApi.deleteFirewallRule(rule.index).then(fetchData)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
