import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import { FullPageLoader } from "@/components/states";
import { useAuth } from "@/context/auth";
import { serverStorage } from "@/lib/api";

export function RequireAuth({ children }: { children: JSX.Element }) {
  const { isAuthenticated, isLoading } = useAuth();
  const [hasServer, setHasServer] = useState<boolean | null>(null);

  useEffect(() => {
    serverStorage.get().then((url) => setHasServer(Boolean(url)));
  }, []);

  if (isLoading || hasServer === null) {
    return <FullPageLoader />;
  }

  if (!hasServer) {
    return <Navigate to="/server-config" replace />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export function RequireAdmin({ children }: { children: JSX.Element }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (!user || user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export function RequireUser({ children }: { children: JSX.Element }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (user?.role === "admin") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
}

export function PublicOnly({ children }: { children: JSX.Element }) {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (isAuthenticated) {
    return <Navigate to={user?.role === "admin" ? "/admin/dashboard" : "/dashboard"} replace />;
  }

  return children;
}
