import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Command, CornerDownLeft, Keyboard, TerminalSquare } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FullPageLoader } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { API_BASE_URL_FALLBACK, serverStorage, tokenStorage } from "@/lib/api";

const shells = ["/bin/sh", "/bin/bash", "/bin/ash", "/bin/zsh"];

export default function ContainerExecPage() {
  const { id } = useParams();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [selectedShell, setSelectedShell] = useState("/bin/sh");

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
    const wsUrl = `${wsProtocol}://${wsBase}/ws/exec/${id}?shell=${encodeURIComponent(selectedShell)}&token=${token}`;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Terminal</title>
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
        theme: { background: '#000', foreground: '#fff', cursor: '#22c55e' },
        fontSize: 14,
        fontFamily: 'Menlo, Monaco, Consolas, "Courier New", monospace',
      });
      const fitAddon = new FitAddon.FitAddon();
      term.loadAddon(fitAddon);
      term.open(document.getElementById('terminal'));
      fitAddon.fit();
      window.addEventListener('resize', () => fitAddon.fit());

      window.socket = new WebSocket("${wsUrl}");
      window.socket.onopen = () => {
        term.write('\\r\\n\\x1b[32mHomelabGO: Connected via xterm.js\\x1b[0m\\r\\n');
        term.focus();
      };
      window.socket.onmessage = (event) => term.write(event.data);
      window.socket.onclose = () => term.write('\\r\\n\\x1b[31mConnection closed.\\x1b[0m\\r\\n');
      window.socket.onerror = () => term.write('\\r\\n\\x1b[31mConnection error.\\x1b[0m\\r\\n');

      term.onData(data => {
        if (window.socket.readyState === WebSocket.OPEN) {
          window.socket.send(data);
        }
      });

      window.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'SEND_KEY' && window.socket.readyState === WebSocket.OPEN) {
          window.socket.send(event.data.payload);
        }
      });
    };
  </script>
</body>
</html>
`;
  }, [token, id, serverUrl, selectedShell]);

  const sendKey = (key: string) => {
    const map: Record<string, string> = {
      ESC: "\x1b",
      TAB: "\t",
      UP: "\x1b[A",
      DOWN: "\x1b[B",
      LEFT: "\x1b[D",
      RIGHT: "\x1b[C",
      "CTRL+C": "\x03",
      "CTRL+Z": "\x1a",
      HOME: "\x1b[H",
      END: "\x1b[F",
    };
    const payload = map[key] || key;
    iframeRef.current?.contentWindow?.postMessage({ type: "SEND_KEY", payload }, "*");
  };

  if (!token || !serverUrl) {
    return <FullPageLoader label="Preparing terminal" />;
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Container Terminal"
        description={`Interactive shell for ${id?.slice(0, 8)}`}
        actions={
          <div className="flex items-center gap-2">
            <Select value={selectedShell} onValueChange={setSelectedShell}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Shell" />
              </SelectTrigger>
              <SelectContent>
                {shells.map((shell) => (
                  <SelectItem key={shell} value={shell}>
                    {shell}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      <Card className="border-border/70 bg-black">
        <CardContent className="p-0">
          <iframe
            ref={iframeRef}
            title="container-terminal"
            srcDoc={htmlContent}
            className="h-[65vh] w-full rounded-lg"
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap gap-2 py-4">
          {[
            "ESC",
            "TAB",
            "CTRL+C",
            "CTRL+Z",
            "UP",
            "DOWN",
            "LEFT",
            "RIGHT",
            "/",
            "-",
          ].map((key) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => sendKey(key)}>
              {key === "CTRL+C" ? <Command className="mr-1 size-3" /> : null}
              {key}
            </Button>
          ))}
          <Button variant="outline" size="sm" onClick={() => sendKey("\n")}> 
            <CornerDownLeft className="mr-1 size-3" />
            Enter
          </Button>
          <Button variant="outline" size="sm" onClick={() => sendKey(" ")}> 
            <Keyboard className="mr-1 size-3" />
            Space
          </Button>
        </CardContent>
      </Card>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <TerminalSquare className="size-4" />
        Use the toolbar for special keys when working in the shell.
      </div>
    </div>
  );
}
