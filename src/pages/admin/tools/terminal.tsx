import { useEffect, useMemo, useState } from "react";
import { Terminal } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FullPageLoader } from "@/components/states";
import { Card, CardContent } from "@/components/ui/card";
import { API_BASE_URL_FALLBACK, serverStorage, tokenStorage } from "@/lib/api";

export default function AdminTerminalPage() {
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
    if (!token || !serverUrl) return "";
    const wsProtocol = serverUrl.startsWith("https") ? "wss" : "ws";
    const wsBase = serverUrl.replace(/https?:\/\//, "");
    const wsUrl = `${wsProtocol}://${wsBase}/admin/tools/terminal?token=${token}`;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Host Terminal</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/xterm@5.3.0/css/xterm.css" />
  <style>
    html, body { margin: 0; padding: 0; height: 100%; width: 100%; background: #000; overflow: hidden; }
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
        cursorBlink: true,
        convertEol: true,
        theme: { background: '#000', foreground: '#fff', cursor: '#22c55e' },
        fontSize: 14,
        fontFamily: 'Menlo, Monaco, Consolas, "Courier New", monospace',
      });
      const fitAddon = new FitAddon.FitAddon();
      term.loadAddon(fitAddon);
      term.open(document.getElementById('terminal'));
      fitAddon.fit();

      const socket = new WebSocket("${wsUrl}");
      socket.onopen = () => {
        term.write('\\r\\n\\x1b[32mHomelabGO: Host terminal connected\\x1b[0m\\r\\n');
        term.focus();
      };
      socket.onmessage = (event) => term.write(event.data);
      socket.onclose = () => term.write('\\r\\n\\x1b[31mConnection closed.\\x1b[0m\\r\\n');
      socket.onerror = () => term.write('\\r\\n\\x1b[31mConnection error.\\x1b[0m\\r\\n');

      term.onData(data => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(data);
        }
      });

      window.addEventListener('resize', () => fitAddon.fit());
    };
  </script>
</body>
</html>
`;
  }, [token, serverUrl]);

  if (!token || !serverUrl) {
    return <FullPageLoader label="Preparing terminal" />;
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Host Terminal" description="Access the backend host shell." />
      <Card className="border-border/70 bg-black">
        <CardContent className="p-0">
          <iframe title="host-terminal" srcDoc={htmlContent} className="h-[70vh] w-full" />
        </CardContent>
      </Card>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Terminal className="size-4" />
        Host terminal uses a PTY on Linux; Windows falls back to basic mode.
      </div>
    </div>
  );
}
