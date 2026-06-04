"use client";

import { useState } from "react";
import { Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export type AiAction = "title" | "content" | "improve" | "seo";

type Props = {
  action: AiAction;
  label: string;
  context: {
    title?: string;
    excerpt?: string;
    content?: string;
    categories?: string[];
    tags?: string[];
  };
  onResult: (text: string) => void;
  disabled?: boolean;
};

export function AiAssistButton({
  action,
  label,
  context,
  onResult,
  disabled,
}: Props) {
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, context }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "AI request failed");
      }
      if (!data?.result) {
        throw new Error("No result returned");
      }
      onResult(data.result);
      toast.success("AI suggestion applied");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI request failed");
    } finally {
      setLoading(false);
    }
  };

  const Icon = action === "improve" ? Wand2 : Sparkles;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-8"
      onClick={() => void run()}
      disabled={disabled || loading}
      aria-busy={loading}
    >
      {loading ? (
        <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
      ) : (
        <Icon className="mr-1 h-3.5 w-3.5" />
      )}
      {label}
    </Button>
  );
}

export function AiAssistBar({
  context,
  onTitle,
  onContent,
  onImprove,
  onSeo,
  canImprove,
}: {
  context: Props["context"];
  onTitle: (t: string) => void;
  onContent: (t: string) => void;
  onImprove: (t: string) => void;
  onSeo: (t: string) => void;
  canImprove?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-3">
      <span className="w-full text-xs font-medium text-muted-foreground">
        AI assist
      </span>
      <AiAssistButton action="title" label="Title" context={context} onResult={onTitle} />
      <AiAssistButton
        action="content"
        label="Draft"
        context={context}
        onResult={onContent}
      />
      <AiAssistButton
        action="improve"
        label="Improve"
        context={context}
        onResult={onImprove}
        disabled={!canImprove}
      />
      <AiAssistButton action="seo" label="SEO" context={context} onResult={onSeo} />
    </div>
  );
}
