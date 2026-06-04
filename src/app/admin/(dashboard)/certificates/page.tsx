"use client";

import { useState } from "react";
import { useFirestoreCrud } from "@/hooks/use-firestore-crud";
import { COLLECTIONS } from "@/lib/firebase";
import { seedCertificates } from "@/data/seed";
import { CrudTable } from "@/components/admin/crud-table";
import { AdminFormDialog } from "@/components/admin/admin-form-dialog";
import { AdminHeader } from "@/components/admin/admin-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ImageUpload from "@/components/ui/image-upload";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { isPersistableImageUrl } from "@/lib/upload";
import type { Certificate } from "@/types";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export default function AdminCertificatesPage() {
  const { items, loading, create, update, remove } =
    useFirestoreCrud<Certificate>(COLLECTIONS.certificates, seedCertificates);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Certificate | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<Certificate>>({
    title: "",
    description: "",
    organization: "",
    date: new Date().toISOString().split("T")[0],
    imageUrl: "",
    fileUrl: "",
    featured: false,
  });

  const resetForm = () => {
    setForm({
      title: "",
      description: "",
      organization: "",
      date: new Date().toISOString().split("T")[0],
      imageUrl: "",
      fileUrl: "",
      featured: false,
    });
  };

  const openCreate = () => {
    setEditing(null);
    resetForm();
    setOpen(true);
  };

  const openEdit = (item: Certificate) => {
    setEditing(item);
    setForm(item);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.title?.trim() || !form.organization?.trim()) {
      toast.error("Title and organization are required");
      return;
    }
    if (!isPersistableImageUrl(form.imageUrl ?? null)) {
      toast.error(
        "Please upload the certificate image or use a public URL. Local previews cannot be saved.",
      );
      return;
    }

    setSaving(true);
    try {
      const data = { ...form } as Omit<Certificate, "id">;
      if (data.imageUrl) data.fileType = "image";
      if (editing) await update(editing.id, data);
      else await create(data);
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <AdminHeader
          title="Certificates"
          description="Upload certificate images with drag-and-drop. Images are stored on Netlify Blob storage."
        />
        <Button variant="gradient" onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" /> Add Certificate
        </Button>
      </div>

      <CrudTable
        items={items}
        loading={loading}
        columns={[
          { key: "title", label: "Title" },
          { key: "organization", label: "Organization" },
          { key: "date", label: "Date" },
        ]}
        onEdit={openEdit}
        onDelete={remove}
      />

      <AdminFormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Certificate" : "Add Certificate"}
        onSave={handleSave}
        saving={saving}
        maxWidth="sm:max-w-xl"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="cert-title">Title</Label>
            <Input
              id="cert-title"
              value={form.title ?? ""}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="cert-org">Organization</Label>
            <Input
              id="cert-org"
              value={form.organization ?? ""}
              onChange={(e) =>
                setForm({ ...form, organization: e.target.value })
              }
            />
          </div>
          <div>
            <Label htmlFor="cert-date">Date</Label>
            <Input
              id="cert-date"
              type="date"
              value={form.date ?? ""}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="cert-desc">Description</Label>
            <Textarea
              id="cert-desc"
              value={form.description ?? ""}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={3}
            />
          </div>
          <ImageUpload
            value={form.imageUrl ?? null}
            onChange={(url) => setForm({ ...form, imageUrl: url ?? undefined })}
            label="Certificate image"
            hint="Drag and drop or upload. Saved to Netlify Blob storage."
          />
          <div>
            <Label htmlFor="cert-file">PDF / file URL (optional)</Label>
            <Input
              id="cert-file"
              value={form.fileUrl ?? ""}
              onChange={(e) => setForm({ ...form, fileUrl: e.target.value })}
              placeholder="https://…"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.featured ?? false}
              onChange={(e) =>
                setForm({ ...form, featured: e.target.checked })
              }
            />
            Featured on homepage
          </label>
        </div>
      </AdminFormDialog>
    </div>
  );
}
