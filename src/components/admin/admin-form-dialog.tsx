"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  onSave: () => void | Promise<void>;
  saveLabel?: string;
  saving?: boolean;
  className?: string;
  maxWidth?: string;
};

export function AdminFormDialog({
  open,
  onOpenChange,
  title,
  children,
  onSave,
  saveLabel = "Save",
  saving = false,
  className,
  maxWidth = "max-w-lg",
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[min(92dvh,900px)] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl",
          maxWidth,
          className,
        )}
      >
        <DialogHeader className="shrink-0 border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          {children}
        </div>
        <div className="shrink-0 border-t border-border bg-card/95 px-4 py-3 backdrop-blur sm:px-6">
          <Button
            variant="gradient"
            className="w-full"
            onClick={() => void onSave()}
            disabled={saving}
            aria-busy={saving}
          >
            {saving ? "Saving…" : saveLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
