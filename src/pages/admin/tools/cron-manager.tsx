import { useEffect, useState } from "react";
import { Clock, Pencil, Plus, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminApi } from "@/lib/api";

interface CronJob {
  id: string;
  schedule: string;
  command: string;
  raw: string;
}

export default function AdminCronManagerPage() {
  const [jobs, setJobs] = useState<CronJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<CronJob | null>(null);
  const [schedule, setSchedule] = useState("* * * * *");
  const [command, setCommand] = useState("");

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getCron();
      setJobs(res || []);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveList = async (newJobs: CronJob[]) => {
    setSaving(true);
    try {
      const payload = newJobs.map((job) => ({ schedule: job.schedule, command: job.command }));
      await adminApi.saveCron(payload);
      setJobs(newJobs);
      setModalOpen(false);
      setEditingJob(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = () => {
    if (!schedule.trim() || !command.trim()) return;
    let updatedJobs = [...jobs];
    if (editingJob) {
      updatedJobs = updatedJobs.map((job) =>
        job.id === editingJob.id ? { ...job, schedule, command } : job
      );
    } else {
      updatedJobs.push({ id: `new-${Date.now()}`, schedule, command, raw: "" });
    }
    handleSaveList(updatedJobs);
  };

  if (isLoading) {
    return <FullPageLoader label="Loading cron jobs" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cron Manager"
        description="Edit scheduled tasks (crontab)."
        actions={
          <Dialog open={modalOpen} onOpenChange={setModalOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => {
                setEditingJob(null);
                setSchedule("* * * * *");
                setCommand("");
              }}>
                <Plus className="mr-2 size-4" />
                Add Job
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingJob ? "Edit Job" : "New Job"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <Input
                  value={schedule}
                  onChange={(event) => setSchedule(event.target.value)}
                  placeholder="* * * * *"
                />
                <Input
                  value={command}
                  onChange={(event) => setCommand(event.target.value)}
                  placeholder="/path/to/script.sh"
                />
                <Button onClick={handleSubmit} disabled={saving}>
                  {saving ? "Saving..." : "Save Job"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-1 py-4">
            <div className="text-xs text-muted-foreground">Total Jobs</div>
            <div className="text-2xl font-semibold">{jobs.length}</div>
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardContent className="space-y-1 py-4 text-xs text-muted-foreground">
            <div className="font-semibold text-foreground">Cron Format</div>
            <div>min hour day month weekday - use * for any value.</div>
          </CardContent>
        </Card>
      </div>

      {jobs.length === 0 ? (
        <EmptyState title="No cron jobs" description="Add a cron job to get started." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Schedule</TableHead>
                <TableHead>Command</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="py-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Clock className="size-3 text-muted-foreground" />
                      <span className="font-mono">{job.schedule}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-2">
                    <div className="max-w-[560px] truncate text-xs text-muted-foreground">{job.command}</div>
                  </TableCell>
                  <TableCell className="py-2 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditingJob(job);
                          setSchedule(job.schedule);
                          setCommand(job.command);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="mr-2 size-3" />
                        Edit
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm">
                            <Trash2 className="mr-2 size-3" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete job?</AlertDialogTitle>
                            <AlertDialogDescription>Remove this cron job permanently.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleSaveList(jobs.filter((item) => item.id !== job.id))}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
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
