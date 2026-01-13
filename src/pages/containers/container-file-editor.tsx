import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Save } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FullPageLoader } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { containerFilesApi } from "@/lib/api";

export default function ContainerFileEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const path = searchParams.get("path") || "";
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchContent = async () => {
      if (!id || !path) return;
      try {
        const data = await containerFilesApi.getContent(id, path);
        setContent(data.content || "");
      } catch (error) {
        console.error(error);
        navigate(-1);
      } finally {
        setIsLoading(false);
      }
    };

    fetchContent();
  }, [id, path, navigate]);

  const handleMessage = useCallback(
    async (event: MessageEvent) => {
      const data = event.data;
      if (data?.type === "SAVE_CONTENT") {
        setIsSaving(true);
        try {
          await containerFilesApi.saveContent(id || "", path, data.payload);
        } finally {
          setIsSaving(false);
        }
      }
    },
    [id, path]
  );

  useEffect(() => {
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [handleMessage]);

  const htmlContent = useMemo(() => {
    const ext = path.split(".").pop() || "txt";
    let lang = "plaintext";
    if (["js", "jsx", "ts", "tsx"].includes(ext)) lang = "javascript";
    if (["html", "xml"].includes(ext)) lang = "html";
    if (["css"].includes(ext)) lang = "css";
    if (["json"].includes(ext)) lang = "json";
    if (["yaml", "yml"].includes(ext)) lang = "yaml";
    if (["go"].includes(ext)) lang = "go";
    if (["py"].includes(ext)) lang = "python";
    if (["sh", "bash"].includes(ext)) lang = "shell";
    if (["md"].includes(ext)) lang = "markdown";
    if (["sql"].includes(ext)) lang = "sql";
    if (["ini", "conf", "cfg"].includes(ext)) lang = "ini";

    const escapedContent = JSON.stringify(content);

    return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    html, body { height: 100%; margin: 0; padding: 0; overflow: hidden; background-color: #0b0b0b; }
    #container { width: 100%; height: 100%; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs/loader.min.js"></script>
</head>
<body>
  <div id="container"></div>
  <script>
    require.config({ paths: { 'vs': 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs' }});
    require(['vs/editor/editor.main'], function() {
      window.editor = monaco.editor.create(document.getElementById('container'), {
        value: ${escapedContent},
        language: '${lang}',
        theme: 'vs-dark',
        automaticLayout: true,
        minimap: { enabled: false },
        fontSize: 14,
        scrollBeyondLastLine: false,
      });

      window.addEventListener('message', function(e) {
        if (e.data && e.data.type === 'GET_CONTENT') {
          window.parent.postMessage({ type: 'SAVE_CONTENT', payload: window.editor.getValue() }, '*');
        }
      });
    });
  </script>
</body>
</html>
`;
  }, [content, path]);

  const handleSave = () => {
    iframeRef.current?.contentWindow?.postMessage({ type: "GET_CONTENT" }, "*");
  };

  if (isLoading) {
    return <FullPageLoader label="Loading file" />;
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={path.split("/").pop() || "Edit File"}
        description={path}
        actions={
          <Button onClick={handleSave} disabled={isSaving}>
            <Save className="mr-2 size-4" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
        }
      />
      <Card className="border-border/70">
        <CardContent className="p-0">
          <iframe ref={iframeRef} title="file-editor" srcDoc={htmlContent} className="h-[70vh] w-full" />
        </CardContent>
      </Card>
    </div>
  );
}
