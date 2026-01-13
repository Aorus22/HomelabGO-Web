import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { TerminalSquare } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FullPageLoader } from "@/components/states";
import { Card, CardContent } from "@/components/ui/card";
import { API_BASE_URL_FALLBACK, serverStorage, tokenStorage } from "@/lib/api";

export default function ContainerLogsPage() {
  const { id } = useParams();
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const t = await tokenStorage.get();
      const url = (await serverStorage.get()) || API_BASE_URL_FALLBACK;
      setToken(t);
      setServerUrl(url);
    };
    init();
  }, []);

  const htmlContent = useMemo(() => {
    if (!token || !id || !serverUrl) return "";
    const wsProtocol = serverUrl.startsWith("https") ? "wss" : "ws";
    const wsBase = serverUrl.replace(/https?:\/\//, "");
    const wsUrl = `${wsProtocol}://${wsBase}/ws/logs/${id}?token=${token}`;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Logs</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/xterm@5.3.0/css/xterm.css" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      height: 100%;
      width: 100%;
      background: #000;
      overflow: hidden;
    }
    #terminal { height: 100%; width: 100%; padding-left: 6px; }
  </style>
</head>
<body>
  <div id="terminal"></div>
  <script src="https://cdn.jsdelivr.net/npm/xterm@5.3.0/lib/xterm.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/xterm-addon-fit@0.8.0/lib/xterm-addon-fit.js"></script>
  <script>
    window.onload = function () {
      const term = new Terminal({
        cursorBlink: false,
        disableStdin: true,
        theme: { background: '#000', foreground: '#fff', cursor: '#000' },
        fontSize: 14,
        fontFamily: 'Menlo, Monaco, Consolas, "Courier New", monospace',
        convertEol: true,
      });
      const fitAddon = new FitAddon.FitAddon();
      term.loadAddon(fitAddon);
      term.open(document.getElementById('terminal'));
      fitAddon.fit();

      window.addEventListener('resize', () => fitAddon.fit());

      const socket = new WebSocket("${wsUrl}");
      socket.onopen = () => term.write('\\x1b[32mHomelabGO: Connected to Container Logs\\x1b[0m\\r\\n');
      socket.onmessage = (event) => term.write(event.data);
      socket.onclose = () => term.write('\\r\\n\\x1b[31mConnection closed.\\x1b[0m\\r\\n');
      socket.onerror = () => term.write('\\r\\n\\x1b[31mConnection error.\\x1b[0m\\r\\n');
    };
  </script>
</body>
</html>
`;
  }, [token, id, serverUrl]);

  if (!token || !serverUrl) {
    return <FullPageLoader label="Preparing logs" />;
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Container Logs" description={`Streaming logs for ${id?.slice(0, 8)}`} />
      <Card className="border-border/70 bg-black">
        <CardContent className="p-0">
          <iframe
            title="container-logs"
            srcDoc={htmlContent}
            className="h-[70vh] w-full rounded-lg"
          />
        </CardContent>
      </Card>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <TerminalSquare className="size-4" />
        Live logs update automatically as the container writes output.
      </div>
    </div>
  );
}
