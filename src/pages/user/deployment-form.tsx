import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FileText, Plus, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { envFilesApi, deploymentsApi, volumesApi } from "@/lib/api";

interface VolumeOption {
  id: number;
  name: string;
  volume_name: string;
}

interface EnvFileOption {
  id: number;
  name: string;
}

interface ServiceVolume {
  id: string;
  volumeId: number | null;
  mountPath: string;
}

interface ServiceEnv {
  id: string;
  key: string;
  value: string;
}

interface Service {
  id: string;
  name: string;
  image: string;
  volumes: ServiceVolume[];
  env: ServiceEnv[];
  envFileIds: number[];
}

export default function DeploymentFormPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditMode = searchParams.get("mode") === "edit";
  const editId = searchParams.get("id");

  const [projectName, setProjectName] = useState("");
  const [activeTab, setActiveTab] = useState<"gui" | "yaml">("gui");
  const [services, setServices] = useState<Service[]>([
    { id: "1", name: "app", image: "", volumes: [], env: [], envFileIds: [] },
  ]);
  const [availableVolumes, setAvailableVolumes] = useState<VolumeOption[]>([]);
  const [availableEnvFiles, setAvailableEnvFiles] = useState<EnvFileOption[]>([]);
  const [rawYaml, setRawYaml] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(isEditMode && editId));

  const [volumeSearch, setVolumeSearch] = useState("");
  const [envFileSearch, setEnvFileSearch] = useState("");

  useEffect(() => {
    const loadOptions = async () => {
      const [vols, envs] = await Promise.all([volumesApi.list(), envFilesApi.list()]);
      setAvailableVolumes(vols);
      setAvailableEnvFiles(envs);
    };

    loadOptions().catch(console.error);
  }, []);

  useEffect(() => {
    const loadDeployment = async () => {
      if (!isEditMode || !editId) return;
      try {
        const data = await deploymentsApi.get(Number(editId));
        setProjectName(data.project_name);
        setRawYaml(data.raw_yaml);
        setActiveTab("yaml");
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    if (isEditMode && editId) {
      loadDeployment();
    }
  }, [isEditMode, editId]);

  const filteredVolumes = useMemo(() => {
    if (!volumeSearch) return availableVolumes;
    return availableVolumes.filter((vol) =>
      `${vol.name} ${vol.volume_name}`.toLowerCase().includes(volumeSearch.toLowerCase())
    );
  }, [availableVolumes, volumeSearch]);

  const filteredEnvFiles = useMemo(() => {
    if (!envFileSearch) return availableEnvFiles;
    return availableEnvFiles.filter((file) => file.name.toLowerCase().includes(envFileSearch.toLowerCase()));
  }, [availableEnvFiles, envFileSearch]);

  const generateYaml = () => {
    let yaml = "version: '3.8'\n\nservices:\n";
    const externalVolumes = new Map<string, string>();

    services.forEach((svc) => {
      if (!svc.name) return;
      yaml += `  ${svc.name}:\n`;
      yaml += `    image: ${svc.image || "nginx:latest"}\n`;
      yaml += "    restart: always\n";

      if (svc.env.length > 0) {
        yaml += "    environment:\n";
        svc.env.forEach((entry) => {
          if (entry.key) yaml += `      - ${entry.key}=${entry.value}\n`;
        });
      }

      if (svc.volumes.length > 0) {
        yaml += "    volumes:\n";
        svc.volumes.forEach((vol) => {
          if (vol.volumeId) {
            const selected = availableVolumes.find((av) => av.id === vol.volumeId);
            if (selected) {
              const friendlyName = selected.name.replace(/[^a-z0-9_]/gi, "_");
              yaml += `      - ${friendlyName}:${vol.mountPath || "/data"}\n`;
              externalVolumes.set(friendlyName, selected.volume_name);
            }
          }
        });
      }

      if (svc.envFileIds.length > 0) {
        yaml += `    x-hlgo-envfiles: [${svc.envFileIds.join(", ")}]\n`;
      }

      yaml += "\n";
    });

    if (externalVolumes.size > 0) {
      yaml += "volumes:\n";
      externalVolumes.forEach((dockerName, friendlyName) => {
        yaml += `  ${friendlyName}:\n`;
        yaml += `    external:\n      name: ${dockerName}\n`;
      });
    }

    return yaml;
  };

  const handleSubmit = async () => {
    if (!projectName.trim()) return;
    const finalYaml = activeTab === "gui" ? generateYaml() : rawYaml;
    if (!finalYaml.trim()) return;

    setIsSubmitting(true);
    try {
      if (isEditMode && editId) {
        await deploymentsApi.update(Number(editId), {
          project_name: projectName.trim(),
          raw_yaml: finalYaml,
        });
      } else {
        await deploymentsApi.create(projectName.trim(), finalYaml);
      }
      navigate("/deployments", { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  const addService = () => {
    setServices((prev) => [
      ...prev,
      { id: Date.now().toString(), name: "", image: "", volumes: [], env: [], envFileIds: [] },
    ]);
  };

  const updateService = (id: string, patch: Partial<Service>) => {
    setServices((prev) => prev.map((svc) => (svc.id === id ? { ...svc, ...patch } : svc)));
  };

  const removeService = (id: string) => {
    setServices((prev) => prev.filter((svc) => svc.id !== id));
  };

  const addEnv = (serviceId: string) => {
    const target = services.find((svc) => svc.id === serviceId);
    if (!target) return;
    updateService(serviceId, {
      env: [...target.env, { id: Date.now().toString(), key: "", value: "" }],
    });
  };

  const updateEnv = (serviceId: string, envId: string, field: "key" | "value", value: string) => {
    const target = services.find((svc) => svc.id === serviceId);
    if (!target) return;
    updateService(serviceId, {
      env: target.env.map((entry) => (entry.id === envId ? { ...entry, [field]: value } : entry)),
    });
  };

  const removeEnv = (serviceId: string, envId: string) => {
    const target = services.find((svc) => svc.id === serviceId);
    if (!target) return;
    updateService(serviceId, {
      env: target.env.filter((entry) => entry.id !== envId),
    });
  };

  const addVolume = (serviceId: string) => {
    const target = services.find((svc) => svc.id === serviceId);
    if (!target) return;
    updateService(serviceId, {
      volumes: [...target.volumes, { id: Date.now().toString(), volumeId: null, mountPath: "" }],
    });
  };

  const updateVolume = (serviceId: string, volumeId: string, patch: Partial<ServiceVolume>) => {
    const target = services.find((svc) => svc.id === serviceId);
    if (!target) return;
    updateService(serviceId, {
      volumes: target.volumes.map((vol) => (vol.id === volumeId ? { ...vol, ...patch } : vol)),
    });
  };

  const removeVolume = (serviceId: string, volumeId: string) => {
    const target = services.find((svc) => svc.id === serviceId);
    if (!target) return;
    updateService(serviceId, {
      volumes: target.volumes.filter((vol) => vol.id !== volumeId),
    });
  };

  const addEnvFile = (serviceId: string, envFileId: number) => {
    const target = services.find((svc) => svc.id === serviceId);
    if (!target) return;
    if (!target.envFileIds.includes(envFileId)) {
      updateService(serviceId, { envFileIds: [...target.envFileIds, envFileId] });
    }
  };

  const removeEnvFile = (serviceId: string, envFileId: number) => {
    const target = services.find((svc) => svc.id === serviceId);
    if (!target) return;
    updateService(serviceId, { envFileIds: target.envFileIds.filter((id) => id !== envFileId) });
  };

  if (isLoading) {
    return <FullPageLoader label="Loading deployment" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEditMode ? "Edit Deployment" : "New Deployment"}
        description="Build a Docker Compose stack using the visual builder or raw YAML."
        actions={
          <Button variant="secondary" onClick={() => navigate("/deployments")}>Back</Button>
        }
      />

      <div className="space-y-3">
        <label className="text-sm font-medium">Project Name</label>
        <Input value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="my-stack" />
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          const nextValue = value as "gui" | "yaml";
          if (nextValue === "yaml") {
            setRawYaml(generateYaml());
          }
          setActiveTab(nextValue);
        }}
      >
        <TabsList>
          <TabsTrigger value="gui">GUI Builder</TabsTrigger>
          <TabsTrigger value="yaml">YAML Preview</TabsTrigger>
        </TabsList>

        <TabsContent value="gui" className="space-y-6">
          {services.map((service, index) => (
            <Card key={service.id} className="border-border/70">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base font-semibold">Service #{index + 1}</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => removeService(service.id)}>
                  <Trash2 className="size-4" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">Container Name</label>
                    <Input value={service.name} onChange={(event) => updateService(service.id, { name: event.target.value })} placeholder="web" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">Image</label>
                    <Input value={service.image} onChange={(event) => updateService(service.id, { image: event.target.value })} placeholder="nginx:latest" />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Volumes</span>
                    <Button variant="ghost" size="sm" onClick={() => addVolume(service.id)}>
                      <Plus className="mr-1 size-3" />
                      Add Volume
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {service.volumes.map((vol) => (
                      <div key={vol.id} className="grid gap-2 md:grid-cols-[1.2fr_1fr_auto]">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" className="justify-start">
                              {availableVolumes.find((av) => av.id === vol.volumeId)?.name || "Select Volume"}
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Select Volume</DialogTitle>
                            </DialogHeader>
                            <Input
                              value={volumeSearch}
                              onChange={(event) => setVolumeSearch(event.target.value)}
                              placeholder="Search volumes"
                              className="mb-3"
                            />
                            <ScrollArea className="h-64">
                              <div className="space-y-2">
                                {filteredVolumes.map((item) => (
                                  <DialogClose asChild key={item.id}>
                                    <Button
                                      variant="ghost"
                                      className="w-full justify-between"
                                      onClick={() => {
                                        updateVolume(service.id, vol.id, { volumeId: item.id });
                                        setVolumeSearch("");
                                      }}
                                    >
                                      <span>{item.name}</span>
                                      <span className="text-xs text-muted-foreground">{item.volume_name}</span>
                                    </Button>
                                  </DialogClose>
                                ))}
                              </div>
                            </ScrollArea>
                          </DialogContent>
                        </Dialog>
                        <Input
                          value={vol.mountPath}
                          onChange={(event) => updateVolume(service.id, vol.id, { mountPath: event.target.value })}
                          placeholder="/container/path"
                        />
                        <Button variant="ghost" size="icon" onClick={() => removeVolume(service.id, vol.id)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Environment Variables</span>
                    <Button variant="ghost" size="sm" onClick={() => addEnv(service.id)}>
                      <Plus className="mr-1 size-3" />
                      Add Env
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {service.env.map((entry) => (
                      <div key={entry.id} className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
                        <Input
                          value={entry.key}
                          onChange={(event) => updateEnv(service.id, entry.id, "key", event.target.value)}
                          placeholder="KEY"
                        />
                        <Input
                          value={entry.value}
                          onChange={(event) => updateEnv(service.id, entry.id, "value", event.target.value)}
                          placeholder="VALUE"
                        />
                        <Button variant="ghost" size="icon" onClick={() => removeEnv(service.id, entry.id)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Env Files</span>
                    <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <Plus className="mr-1 size-3" />
                          Add File
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Select Env File</DialogTitle>
                        </DialogHeader>
                        <Input
                          value={envFileSearch}
                          onChange={(event) => setEnvFileSearch(event.target.value)}
                          placeholder="Search env files"
                          className="mb-3"
                        />
                        <ScrollArea className="h-64">
                          <div className="space-y-2">
                            {filteredEnvFiles.map((file) => (
                              <DialogClose asChild key={file.id}>
                                <Button
                                  variant="ghost"
                                  className="w-full justify-between"
                                  onClick={() => {
                                    addEnvFile(service.id, file.id);
                                    setEnvFileSearch("");
                                  }}
                                >
                                  <span>{file.name}</span>
                                  <FileText className="size-4 text-muted-foreground" />
                                </Button>
                              </DialogClose>
                            ))}
                          </div>
                        </ScrollArea>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {service.envFileIds.length === 0 ? (
                      <Badge variant="outline" className="text-muted-foreground">No env files attached</Badge>
                    ) : (
                      service.envFileIds.map((envId) => {
                        const file = availableEnvFiles.find((item) => item.id === envId);
                        return (
                          <Badge key={envId} variant="secondary" className="gap-2">
                            {file?.name || `ID: ${envId}`}
                            <button type="button" onClick={() => removeEnvFile(service.id, envId)}>
                              <Trash2 className="size-3" />
                            </button>
                          </Badge>
                        );
                      })
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          <Button variant="secondary" onClick={addService}>
            <Plus className="mr-2 size-4" />
            Add Service
          </Button>
        </TabsContent>

        <TabsContent value="yaml">
          <Textarea
            value={rawYaml}
            onChange={(event) => setRawYaml(event.target.value)}
            className="min-h-[420px] font-mono text-sm"
          />
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button onClick={handleSubmit} disabled={isSubmitting || !projectName.trim()}>
          {isSubmitting ? "Saving..." : isEditMode ? "Update Deployment" : "Deploy Stack"}
        </Button>
      </div>
    </div>
  );
}
