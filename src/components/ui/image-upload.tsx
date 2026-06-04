"use client";

import { useCallback, useRef, useState } from "react";
import { ImageIcon, Link2, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { validateImageFile } from "@/lib/upload";

type Props = {
  value?: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  accept?: string;
  maxSizeMb?: number;
  hint?: string;
};

export default function ImageUpload({
  value,
  onChange,
  label = "Image",
  accept = "image/jpeg,image/png,image/webp,image/gif,image/avif",
  maxSizeMb = 5,
  hint,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [urlInput, setUrlInput] = useState("");
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = pendingPreview ?? value ?? null;

  const uploadFile = useCallback(
    async (f: File) => {
      setError(null);
      const validationError = validateImageFile(f, maxSizeMb);
      if (validationError) {
        setError(validationError);
        return;
      }

      const localPreview = URL.createObjectURL(f);
      setPendingPreview(localPreview);

      try {
        setLoading(true);
        const fd = new FormData();
        fd.append("file", f);
        fd.append("filename", f.name);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok || !data?.url) {
          throw new Error(data?.error || "Upload failed");
        }
        onChange(data.url);
        setPendingPreview(null);
      } catch (e) {
        setPendingPreview(null);
        const message =
          e instanceof Error ? e.message : "Upload failed; please try again.";
        setError(message);
      } finally {
        setLoading(false);
        URL.revokeObjectURL(localPreview);
      }
    },
    [maxSizeMb, onChange],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const f = e.dataTransfer.files?.[0];
      if (f) void uploadFile(f);
    },
    [uploadFile],
  );

  const handleUseUrl = () => {
    setError(null);
    try {
      const trimmed = urlInput.trim();
      new URL(trimmed);
      const img = new Image();
      img.onload = () => {
        setPendingPreview(null);
        onChange(trimmed);
      };
      img.onerror = () => setError("Could not load image from URL");
      img.src = trimmed;
    } catch {
      setError("Invalid URL");
    }
  };

  const clear = () => {
    setPendingPreview(null);
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="text-sm font-medium">{label}</h4>
        <div className="ml-auto flex gap-1 rounded-lg border border-border p-0.5">
          <Button
            type="button"
            variant={mode === "upload" ? "secondary" : "ghost"}
            size="sm"
            className="h-8"
            onClick={() => setMode("upload")}
          >
            <Upload className="mr-1 h-3.5 w-3.5" />
            Upload
          </Button>
          <Button
            type="button"
            variant={mode === "url" ? "secondary" : "ghost"}
            size="sm"
            className="h-8"
            onClick={() => setMode("url")}
          >
            <Link2 className="mr-1 h-3.5 w-3.5" />
            URL
          </Button>
        </div>
      </div>

      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}

      <div className="rounded-xl border border-border bg-muted/20 p-3">
        {mode === "upload" && (
          <div
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors",
              dragging
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50 hover:bg-muted/40",
            )}
            aria-label={`Upload ${label}`}
          >
            <input
              ref={inputRef}
              accept={accept}
              type="file"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadFile(f);
              }}
            />
            {loading ? (
              <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
            ) : (
              <ImageIcon className="h-8 w-8 text-muted-foreground" aria-hidden />
            )}
            <div>
              <p className="text-sm font-medium">
                {dragging ? "Drop image here" : "Drag & drop or click to upload"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                JPEG, PNG, WebP, GIF, AVIF · max {maxSizeMb}MB
              </p>
            </div>
          </div>
        )}

        {mode === "url" && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/image.jpg"
              aria-label="Image URL"
            />
            <Button type="button" onClick={handleUseUrl} className="shrink-0">
              Use URL
            </Button>
          </div>
        )}

        {error && (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {preview && (
          <div className="relative mt-3 overflow-hidden rounded-lg border border-border bg-background">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Preview"
              className="mx-auto max-h-56 w-full object-contain"
            />
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="absolute right-2 top-2 h-8 w-8"
              onClick={(e) => {
                e.stopPropagation();
                clear();
              }}
              aria-label="Remove image"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
