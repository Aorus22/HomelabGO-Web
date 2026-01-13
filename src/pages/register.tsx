import { ChangeEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFieldChange =
    (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => {
      setter(event.target.value);
      clearError();
      setLocalError(null);
    };

  const handleRegister = async () => {
    if (!username.trim() || !password) return;
    if (password !== confirmPassword) {
      setLocalError("Password tidak sama");
      return;
    }
    if (password.length < 6) {
      setLocalError("Password minimal 6 karakter");
      return;
    }

    const success = await register(username.trim(), password);
    if (success) {
      navigate("/dashboard", { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <Card className="w-full max-w-lg border-border/70 bg-card/80 shadow-lg">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <UserPlus className="size-8" />
          </div>
          <CardTitle className="text-3xl font-semibold">Daftar Akun</CardTitle>
          <CardDescription>Buat akun baru untuk memulai</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Username</label>
            <Input
              value={username}
              onChange={handleFieldChange(setUsername)}
              placeholder="Pilih username"
              autoComplete="username"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Password</label>
            <Input
              value={password}
              onChange={handleFieldChange(setPassword)}
              placeholder="Minimal 6 karakter"
              type="password"
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Konfirmasi Password</label>
            <Input
              value={confirmPassword}
              onChange={handleFieldChange(setConfirmPassword)}
              placeholder="Ulangi password"
              type="password"
              autoComplete="new-password"
            />
          </div>

          {localError || error ? (
            <Alert variant="destructive">
              <AlertTitle>Registration error</AlertTitle>
              <AlertDescription>{localError || error}</AlertDescription>
            </Alert>
          ) : null}

          <Button className="w-full" onClick={handleRegister} disabled={isLoading || !username.trim() || !password || !confirmPassword}>
            {isLoading ? "Registering..." : "Daftar"}
          </Button>

          <div className="text-center text-sm text-muted-foreground">
            Sudah punya akun?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
