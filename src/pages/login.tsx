import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn, Server } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth";
import { API_BASE_URL_FALLBACK, serverStorage } from "@/lib/api";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading, error, clearError, user } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [serverUrl, setServerUrl] = useState<string | null>(null);

  useEffect(() => {
    serverStorage.get().then((url) => setServerUrl(url || API_BASE_URL_FALLBACK));
  }, []);

  useEffect(() => {
    clearError();
  }, [username, password]);

  const handleLogin = async () => {
    if (!username.trim() || !password) return;
    const success = await login(username.trim(), password);
    if (success) {
      navigate(user?.role === "admin" ? "/admin/dashboard" : "/dashboard", { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <Card className="w-full max-w-lg border-border/70 bg-card/80 shadow-lg">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <LogIn className="size-8" />
          </div>
          <CardTitle className="text-3xl font-semibold">HomelabGO</CardTitle>
          <CardDescription>PaaS Manager for your Homelab</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Username</label>
            <Input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter your username"
              autoComplete="username"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Password</label>
            <Input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              type="password"
              autoComplete="current-password"
            />
          </div>

          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Login failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <Button className="w-full" onClick={handleLogin} disabled={isLoading || !username.trim() || !password}>
            {isLoading ? "Logging in..." : "Login"}
          </Button>

          <div className="text-center text-sm text-muted-foreground">
            Belum punya akun?{" "}
            <Link to="/register" className="font-medium text-primary hover:underline">
              Daftar
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Server className="size-4" />
              Connected to:
            </div>
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="truncate font-medium">
                {serverUrl?.replace(/^https?:\/\//, "") || "Default Server"}
              </span>
              <Link to="/server-config" className="text-primary hover:underline">
                Change
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
