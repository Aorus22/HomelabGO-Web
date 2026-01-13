import { Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "next-themes";

import "./App.css";
import { AppShell } from "@/components/app-shell";
import { FullPageLoader } from "@/components/states";
import { RequireAdmin, RequireAuth, RequireUser, PublicOnly } from "@/components/route-guards";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/auth";

import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import ServerConfigPage from "@/pages/server-config";

import DashboardPage from "@/pages/user/dashboard";
import DeploymentsPage from "@/pages/user/deployments";
import DeploymentFormPage from "@/pages/user/deployment-form";
import DeploymentDetailPage from "@/pages/user/deployment-detail";
import EnvFilesPage from "@/pages/user/envfiles";
import EnvFileEditorPage from "@/pages/user/envfile-editor";
import VolumesPage from "@/pages/user/volumes";
import UserSettingsPage from "@/pages/user/settings";

import ContainerDetailPage from "@/pages/containers/container-detail";
import ContainerLogsPage from "@/pages/containers/container-logs";
import ContainerExecPage from "@/pages/containers/container-exec";
import ContainerFilesPage from "@/pages/containers/container-files";
import ContainerFileEditorPage from "@/pages/containers/container-file-editor";

import AdminDashboardPage from "@/pages/admin/dashboard";
import AdminUsersPage from "@/pages/admin/users";
import AdminUserDetailPage from "@/pages/admin/user-detail";
import AdminUserDeploymentContainersPage from "@/pages/admin/user-deployment-containers";
import AdminDockerMenuPage from "@/pages/admin/docker/menu";
import AdminDockerContainersPage from "@/pages/admin/docker/containers";
import AdminDockerImagesPage from "@/pages/admin/docker/images";
import AdminDockerNetworksPage from "@/pages/admin/docker/networks";
import AdminDockerVolumesPage from "@/pages/admin/docker/volumes";
import AdminToolsMenuPage from "@/pages/admin/tools/menu";
import AdminProcessesPage from "@/pages/admin/tools/processes";
import AdminSpeedtestPage from "@/pages/admin/tools/speedtest";
import AdminTerminalPage from "@/pages/admin/tools/terminal";
import AdminFilesPage from "@/pages/admin/tools/files";
import AdminEditorPage from "@/pages/admin/tools/editor";
import AdminCronManagerPage from "@/pages/admin/tools/cron-manager";
import AdminServicesPage from "@/pages/admin/tools/services";
import AdminPortsPage from "@/pages/admin/tools/ports";
import AdminNetworkInterfacesPage from "@/pages/admin/tools/network-interfaces";
import AdminFirewallPage from "@/pages/admin/tools/firewall";
import AdminRclonePage from "@/pages/admin/tools/rclone";
import AdminSettingsPage from "@/pages/admin/settings";

function RoleRedirect() {
  const { user } = useAuth();
  if (user?.role === "admin") {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <Navigate to="/dashboard" replace />;
}

function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-3 text-center">
      <div className="text-3xl font-semibold">Page not found</div>
      <p className="text-sm text-muted-foreground">The page you are looking for does not exist.</p>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<FullPageLoader />}>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicOnly>
                    <LoginPage />
                  </PublicOnly>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnly>
                    <RegisterPage />
                  </PublicOnly>
                }
              />
              <Route path="/server-config" element={<ServerConfigPage />} />

              <Route
                path="/"
                element={
                  <RequireAuth>
                    <AppShell />
                  </RequireAuth>
                }
              >
                <Route index element={<RoleRedirect />} />

                <Route
                  path="dashboard"
                  element={
                    <RequireUser>
                      <DashboardPage />
                    </RequireUser>
                  }
                />
                <Route
                  path="deployments"
                  element={
                    <RequireUser>
                      <DeploymentsPage />
                    </RequireUser>
                  }
                />
                <Route
                  path="deployments/new"
                  element={
                    <RequireUser>
                      <DeploymentFormPage />
                    </RequireUser>
                  }
                />
                <Route
                  path="deployments/:id"
                  element={
                    <RequireUser>
                      <DeploymentDetailPage />
                    </RequireUser>
                  }
                />
                <Route
                  path="envfiles"
                  element={
                    <RequireUser>
                      <EnvFilesPage />
                    </RequireUser>
                  }
                />
                <Route
                  path="envfiles/:id"
                  element={
                    <RequireUser>
                      <EnvFileEditorPage />
                    </RequireUser>
                  }
                />
                <Route
                  path="volumes"
                  element={
                    <RequireUser>
                      <VolumesPage />
                    </RequireUser>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <RequireUser>
                      <UserSettingsPage />
                    </RequireUser>
                  }
                />

                <Route path="containers/:id" element={<ContainerDetailPage />} />
                <Route path="containers/:id/logs" element={<ContainerLogsPage />} />
                <Route path="containers/:id/exec" element={<ContainerExecPage />} />
                <Route path="containers/:id/files" element={<ContainerFilesPage />} />
                <Route path="containers/:id/files/edit" element={<ContainerFileEditorPage />} />

                <Route
                  path="admin/dashboard"
                  element={
                    <RequireAdmin>
                      <AdminDashboardPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/users"
                  element={
                    <RequireAdmin>
                      <AdminUsersPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/users/:id"
                  element={
                    <RequireAdmin>
                      <AdminUserDetailPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/users/:id/deployments/:did"
                  element={
                    <RequireAdmin>
                      <AdminUserDeploymentContainersPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/docker"
                  element={
                    <RequireAdmin>
                      <AdminDockerMenuPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/docker/containers"
                  element={
                    <RequireAdmin>
                      <AdminDockerContainersPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/docker/images"
                  element={
                    <RequireAdmin>
                      <AdminDockerImagesPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/docker/networks"
                  element={
                    <RequireAdmin>
                      <AdminDockerNetworksPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/docker/volumes"
                  element={
                    <RequireAdmin>
                      <AdminDockerVolumesPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools"
                  element={
                    <RequireAdmin>
                      <AdminToolsMenuPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/processes"
                  element={
                    <RequireAdmin>
                      <AdminProcessesPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/speedtest"
                  element={
                    <RequireAdmin>
                      <AdminSpeedtestPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/terminal"
                  element={
                    <RequireAdmin>
                      <AdminTerminalPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/files"
                  element={
                    <RequireAdmin>
                      <AdminFilesPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/editor"
                  element={
                    <RequireAdmin>
                      <AdminEditorPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/cron-manager"
                  element={
                    <RequireAdmin>
                      <AdminCronManagerPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/services"
                  element={
                    <RequireAdmin>
                      <AdminServicesPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/ports"
                  element={
                    <RequireAdmin>
                      <AdminPortsPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/network-interfaces"
                  element={
                    <RequireAdmin>
                      <AdminNetworkInterfacesPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/firewall"
                  element={
                    <RequireAdmin>
                      <AdminFirewallPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/tools/rclone"
                  element={
                    <RequireAdmin>
                      <AdminRclonePage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="admin/settings"
                  element={
                    <RequireAdmin>
                      <AdminSettingsPage />
                    </RequireAdmin>
                  }
                />

                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
        <Toaster richColors />
      </AuthProvider>
    </ThemeProvider>
  );
}
