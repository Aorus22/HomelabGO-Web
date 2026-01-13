import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, Loader2, Server } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { API_BASE_URL_FALLBACK, serverStorage, systemApi } from "@/lib/api";

export default function ServerConfigPage() {
  const navigate = useNavigate();
  const [url, setUrl] = useState("https://");
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    serverStorage.get().then((stored) => {
      if (stored) setUrl(stored);
      else setUrl(API_BASE_URL_FALLBACK);
    });
  }, []);

  const handleConnect = async () => {
    if (!url.trim()) {
      setError("Please enter a server URL.");
      return;
    }

    setError(null);
    setIsValidating(true);

    try {
      let formattedUrl = url.trim();
      if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
        formattedUrl = `https://${formattedUrl}`;
      }

      const isValid = await systemApi.validateServer(formattedUrl);
      if (isValid) {
        await serverStorage.set(formattedUrl);
        navigate("/login", { replace: true });
      } else {
        setError("Could not connect to HomelabGO server. Please check the URL.");
      }
    } catch {
      setError("Connection failed.");
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <Card className="w-full max-w-xl border-border/70 bg-card/80 shadow-lg">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Server className="size-8" />
          </div>
          <CardTitle className="text-3xl font-semibold">HomelabGO</CardTitle>
          <CardDescription>Connect to your personal server</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Server URL</label>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setError(null);
                }}
                placeholder="https://homelab.example.com"
                className="pl-9"
              />
            </div>
          </div>

          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Connection error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <Button size="lg" className="w-full" onClick={handleConnect} disabled={isValidating}>
            {isValidating ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Connecting...
              </span>
            ) : (
              "Connect to Server"
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
