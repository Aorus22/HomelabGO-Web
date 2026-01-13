import { useState } from "react";
import { Download, Gauge, Loader2, RefreshCcw, Timer, Upload } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { adminApi } from "@/lib/api";

type Phase = "idle" | "testing" | "done";

export default function AdminSpeedtestPage() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<{ download: number; upload: number; ping: number; server: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runSpeedtest = async () => {
    setPhase("testing");
    setResult(null);
    setError(null);

    try {
      const data = await adminApi.runSpeedtest();
      setResult(data);
      setPhase("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Speedtest failed");
      setPhase("idle");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Speedtest"
        description="Check server network speed and latency."
        actions={
          <Button onClick={runSpeedtest} disabled={phase === "testing"}>
            {phase === "done" ? <RefreshCcw className="mr-2 size-4" /> : null}
            {phase === "testing" ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Running...
              </span>
            ) : (
              "Start Speedtest"
            )}
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-6">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {phase === "testing" ? <Loader2 className="size-5 animate-spin" /> : <Gauge className="size-5" />}
            </div>
            <div>
              <div className="text-sm font-semibold">
                {phase === "testing" ? "Running speedtest..." : phase === "done" ? "Last test complete" : "Ready to test"}
              </div>
              <div className="text-xs text-muted-foreground">
                {phase === "testing" ? "This may take 30-60 seconds." : "Measure server bandwidth and latency."}
              </div>
            </div>
          </div>
          <Badge variant={phase === "testing" ? "secondary" : phase === "done" ? "default" : "outline"}>
            {phase.toUpperCase()}
          </Badge>
        </CardContent>
      </Card>

      {result && phase === "done" ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="space-y-2 py-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Download className="size-4 text-blue-500" />
                Download
              </div>
              <div className="text-3xl font-semibold text-blue-500">{result.download.toFixed(2)} Mbps</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 py-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Upload className="size-4 text-emerald-500" />
                Upload
              </div>
              <div className="text-3xl font-semibold text-emerald-500">{result.upload.toFixed(2)} Mbps</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 py-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Timer className="size-4 text-amber-500" />
                Ping
              </div>
              <div className="text-3xl font-semibold text-amber-500">{result.ping.toFixed(0)} ms</div>
            </CardContent>
          </Card>
          <Card className="md:col-span-3">
            <CardContent className="flex items-center justify-between gap-4 py-4">
              <div>
                <div className="text-xs text-muted-foreground">Server</div>
                <div className="text-sm font-semibold">{result.server}</div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Speedtest failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
