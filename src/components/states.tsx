import { FileX2, Inbox } from "lucide-react";

import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";

export function FullPageLoader({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center gap-2 text-muted-foreground">
      <Spinner className="size-5" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  className,
  icon = "inbox",
}: {
  title: string;
  description?: string;
  className?: string;
  icon?: "inbox" | "file";
}) {
  const Icon = icon === "file" ? FileX2 : Inbox;

  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/40 px-6 py-10 text-center", className)}>
      <Icon className="size-6 text-muted-foreground" />
      <div className="text-base font-semibold">{title}</div>
      {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
    </div>
  );
}
