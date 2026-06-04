"use client";

import { useState } from "react";
import { useFirestoreCrud } from "@/hooks/use-firestore-crud";
import { COLLECTIONS } from "@/lib/firebase";
import { seedProjects } from "@/data/seed";
import { CrudTable } from "@/components/admin/crud-table";
import { AdminFormDialog } from "@/components/admin/admin-form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ImageUpload from "@/components/ui/image-upload";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { slugify } from "@/lib/utils";
import { isPersistableImageUrl } from "@/lib/upload";
import type { Project } from "@/types";
import { Plus } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { toast } from "sonner";

const empty: Omit<Project, "id"> = {
  slug: "",
  title: "",
  description: "",
  thumbnail: "",
  technologies: [],
  featured: false,
  createdAt: new Date().toISOString().split("T")[0],
};

export default function AdminProjectsPage() {
  const { items, loading, create, update, remove } = useFirestoreCrud<Project>(
    COLLECTIONS.projects,
    seedProjects,
  );
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };

  const openEdit = (item: Project) => {
    setEditing(item);
    setForm({
      slug: item.slug,
      title: item.title,
      description: item.description,
      thumbnail: item.thumbnail,
      technologies: item.technologies,
      githubUrl: item.githubUrl,
      liveUrl: item.liveUrl,
      featured: item.featured,
      caseStudy: item.caseStudy,
      challenges: item.challenges,
      solutions: item.solutions,
      lessons: item.lessons,
      createdAt: item.createdAt,
    });
    setOpen(true);
  };

  const handleSave = async () => {
    const data = {
      ...form,
      slug: form.slug || slugify(form.title),
      technologies: Array.isArray(form.technologies)
        ? form.technologies
        : String(form.technologies)
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
    };

    if (!data.title?.trim()) {
      toast.error("Title is required");
      return;
    }

    if (!isPersistableImageUrl(data.thumbnail)) {
      toast.error(
        "Upload the thumbnail to storage or use a public URL before saving.",
      );
      return;
    }

    setSaving(true);
    try {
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
          title="Projects"
          description="Manage portfolio projects with Netlify Blob thumbnails, tech stack, and links."
        />
        <Button variant="gradient" onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" /> Add Project
        </Button>
      </div>

      <CrudTable
        items={items}
        loading={loading}
        columns={[
          { key: "title", label: "Title" },
          {
            key: "thumbnail",
            label: "Thumbnail",
            render: (p) =>
              p.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.thumbnail}
                  alt=""
                  className="h-10 w-16 rounded object-cover"
                />
              ) : (
                "—"
              ),
          },
          {
            key: "featured",
            label: "Featured",
            render: (p) => (p.featured ? "Yes" : "No"),
          },
        ]}
        onEdit={openEdit}
        onDelete={remove}
      />

      <AdminFormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Project" : "Add Project"}
        onSave={handleSave}
        saving={saving}
        className="sm:max-w-2xl"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="proj-title">Title</Label>
            <Input
              id="proj-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="proj-slug">Slug</Label>
            <Input
              id="proj-slug"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="auto-generated from title"
            />
          </div>
          <div>
            <Label htmlFor="proj-desc">Description</Label>
            <Textarea
              id="proj-desc"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={3}
            />
          </div>
          <ImageUpload
            value={form.thumbnail || null}
            onChange={(url) => setForm({ ...form, thumbnail: url ?? "" })}
            label="Project thumbnail"
            hint="Uploaded to Netlify Blob storage. JPEG, PNG, WebP, GIF, or AVIF up to 5MB."
          />
          <div>
            <Label htmlFor="proj-tech">Technologies (comma-separated)</Label>
            <Input
              id="proj-tech"
              value={
                Array.isArray(form.technologies)
                  ? form.technologies.join(", ")
                  : ""
              }
              onChange={(e) =>
                setForm({
                  ...form,
                  technologies: e.target.value
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="proj-github">GitHub URL</Label>
              <Input
                id="proj-github"
                value={form.githubUrl ?? ""}
                onChange={(e) =>
                  setForm({ ...form, githubUrl: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="proj-live">Live URL</Label>
              <Input
                id="proj-live"
                value={form.liveUrl ?? ""}
                onChange={(e) =>
                  setForm({ ...form, liveUrl: e.target.value })
                }
              />
            </div>
          </div>
          <div>
            <Label htmlFor="proj-case">Case study</Label>
            <Textarea
              id="proj-case"
              value={form.caseStudy ?? ""}
              onChange={(e) =>
                setForm({ ...form, caseStudy: e.target.value })
              }
              rows={4}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) =>
                setForm({ ...form, featured: e.target.checked })
              }
            />
            Featured project
          </label>
        </div>
      </AdminFormDialog>
    </div>
  );
}
