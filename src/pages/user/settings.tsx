import { useEffect, useState } from "react";
import { LogOut, Server } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/context/auth";
import { API_BASE_URL_FALLBACK, cloudflareApi, serverStorage } from "@/lib/api";

export default function UserSettingsPage() {
  const { user, logout } = useAuth();
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [cfConfigured, setCfConfigured] = useState(false);
  const [cfRunning, setCfRunning] = useState(false);
  const [cfToken, setCfToken] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    serverStorage.get().then((url) => setServerUrl(url || API_BASE_URL_FALLBACK));
  }, []);

  const fetchCloudflareStatus = async () => {
    try {
      const [config, status] = await Promise.all([
        cloudflareApi.getConfig().catch(() => ({ configured: false })),
        cloudflareApi.getStatus().catch(() => ({ running: false })),
      ]);
      setCfConfigured(config.configured);
      setCfRunning(status.running);
    } catch (error) {
      console.error("Failed to fetch Cloudflare status:", error);
    }
  };

  useEffect(() => {
    fetchCloudflareStatus();
  }, []);

  const handleSaveCloudflare = async () => {
    if (!cfToken.trim()) return;
    setIsSaving(true);
    try {
      await cloudflareApi.updateConfig(cfToken.trim());
      setCfToken("");
      setCfConfigured(true);
      fetchCloudflareStatus();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Update your account and tunnel settings." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
            {user?.username?.charAt(0).toUpperCase() || "U"}
          </div>
          <div>
            <div className="text-sm font-semibold">{user?.username || "User"}</div>
            <div className="text-xs capitalize text-muted-foreground">{user?.role || "user"}</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Server</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Server className="size-4 text-muted-foreground" />
          <div className="text-sm font-medium">
            {serverUrl?.replace(/^https?:\/\//, "") || "Loading..."}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <span className="text-sm">Dark Mode</span>
          <ThemeToggle />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cloudflare Tunnel</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm">Status</span>
            <Badge variant={cfRunning ? "default" : "secondary"}>
              {cfRunning ? "Running" : "Not Running"}
            </Badge>
          </div>

          <Input
            value={cfToken}
            onChange={(event) => setCfToken(event.target.value)}
            placeholder={cfConfigured ? "Token configured" : "Enter your tunnel token"}
            type="password"
          />

          <Button onClick={handleSaveCloudflare} disabled={isSaving || !cfToken.trim()}>
            {isSaving ? "Saving..." : cfConfigured ? "Update & Deploy" : "Save & Deploy"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex items-center justify-between py-4">
          <div>
            <div className="text-sm font-semibold">Logout</div>
            <div className="text-xs text-muted-foreground">End your current session.</div>
          </div>
          <Button variant="destructive" onClick={logout}>
            <LogOut className="mr-2 size-4" />
            Logout
          </Button>
        </CardContent>
      </Card>

      <div className="text-center text-xs text-muted-foreground">HomelabGO v1.0.0</div>
    </div>
  );
}
