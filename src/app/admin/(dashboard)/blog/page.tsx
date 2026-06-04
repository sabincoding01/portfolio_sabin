"use client";

import { useState } from "react";
import { useFirestoreCrud } from "@/hooks/use-firestore-crud";
import { COLLECTIONS } from "@/lib/firebase";
import { seedBlogPosts } from "@/data/seed";
import { CrudTable } from "@/components/admin/crud-table";
import { AdminFormDialog } from "@/components/admin/admin-form-dialog";
import { AdminHeader } from "@/components/admin/admin-header";
import { AiAssistBar } from "@/components/admin/ai-assist";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ImageUpload from "@/components/ui/image-upload";
import { slugify } from "@/lib/utils";
import { isPersistableImageUrl } from "@/lib/upload";
import type { BlogPost } from "@/types";
import { Plus } from "lucide-react";
import { toast } from "sonner";

const emptyForm: Partial<BlogPost> = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  coverImage: "",
  categories: [],
  tags: [],
  seoTitle: "",
  seoDescription: "",
  publishedAt: new Date().toISOString().split("T")[0],
  author: "Sabin Timalsina",
  featured: false,
  commentsEnabled: true,
  likes: 0,
};

export default function AdminBlogPage() {
  const { items, loading, create, update, remove } = useFirestoreCrud<BlogPost>(
    COLLECTIONS.blogPosts,
    seedBlogPosts,
  );
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [form, setForm] = useState<Partial<BlogPost>>(emptyForm);
  const [saving, setSaving] = useState(false);

  const aiContext = {
    title: form.title,
    excerpt: form.excerpt,
    content: form.content,
    categories: form.categories,
    tags: form.tags,
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (item: BlogPost) => {
    setEditing(item);
    setForm(item);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.title?.trim()) {
      toast.error("Title is required");
      return;
    }
    if (form.coverImage && !isPersistableImageUrl(form.coverImage)) {
      toast.error("Upload the featured image before saving.");
      return;
    }

    setSaving(true);
    try {
      const data = {
        ...form,
        slug: form.slug || slugify(form.title ?? ""),
        categories: Array.isArray(form.categories) ? form.categories : [],
        tags: Array.isArray(form.tags) ? form.tags : [],
        likes: form.likes ?? 0,
      };
      if (editing) await update(editing.id, data);
      else await create(data as Omit<BlogPost, "id">);
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <AdminHeader
          title="Blog Posts"
          description="Rich markdown editor, featured images, SEO fields, and AI writing assist."
        />
        <Button variant="gradient" onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" /> Add Post
        </Button>
      </div>

      <CrudTable
        items={items}
        loading={loading}
        columns={[
          { key: "title", label: "Title" },
          { key: "publishedAt", label: "Published" },
          {
            key: "likes",
            label: "Likes",
            render: (p) => String(p.likes ?? 0),
          },
        ]}
        onEdit={openEdit}
        onDelete={remove}
      />

      <AdminFormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Blog Post" : "Add Blog Post"}
        onSave={handleSave}
        saving={saving}
        className="sm:max-w-3xl"
      >
        <div className="space-y-4">
          <AiAssistBar
            context={aiContext}
            onTitle={(t) =>
              setForm((f) => ({ ...f, title: t, slug: slugify(t) }))
            }
            onContent={(c) => setForm((f) => ({ ...f, content: c }))}
            onImprove={(c) => setForm((f) => ({ ...f, content: c }))}
            onSeo={(d) => setForm((f) => ({ ...f, seoDescription: d }))}
            canImprove={Boolean(form.content?.trim())}
          />

          <div>
            <Label htmlFor="blog-title">Title</Label>
            <Input
              id="blog-title"
              value={form.title ?? ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  title: e.target.value,
                  slug: slugify(e.target.value),
                })
              }
            />
          </div>
          <div>
            <Label htmlFor="blog-slug">Slug</Label>
            <Input
              id="blog-slug"
              value={form.slug ?? ""}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="blog-excerpt">Excerpt</Label>
            <Textarea
              id="blog-excerpt"
              value={form.excerpt ?? ""}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              rows={2}
            />
          </div>

          <ImageUpload
            value={form.coverImage ?? null}
            onChange={(url) => setForm({ ...form, coverImage: url ?? undefined })}
            label="Featured image"
          />

          <div>
            <Label>Content</Label>
            <div className="mt-2">
              <MarkdownEditor
                value={form.content ?? ""}
                onChange={(content) => setForm({ ...form, content })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="blog-categories">Categories (comma-separated)</Label>
              <Input
                id="blog-categories"
                value={
                  Array.isArray(form.categories) ? form.categories.join(", ") : ""
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    categories: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
            <div>
              <Label htmlFor="blog-tags">Tags (comma-separated)</Label>
              <Input
                id="blog-tags"
                value={Array.isArray(form.tags) ? form.tags.join(", ") : ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tags: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
          </div>

          <div className="rounded-xl border border-border p-4 space-y-3">
            <h3 className="text-sm font-semibold">SEO</h3>
            <div>
              <Label htmlFor="blog-seo-title">SEO title</Label>
              <Input
                id="blog-seo-title"
                value={form.seoTitle ?? ""}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                placeholder={form.title}
              />
            </div>
            <div>
              <Label htmlFor="blog-seo-desc">SEO description</Label>
              <Textarea
                id="blog-seo-desc"
                value={form.seoDescription ?? ""}
                onChange={(e) =>
                  setForm({ ...form, seoDescription: e.target.value })
                }
                rows={2}
                maxLength={160}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {(form.seoDescription ?? "").length}/160 characters
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="blog-date">Published date</Label>
            <Input
              id="blog-date"
              type="date"
              value={form.publishedAt ?? ""}
              onChange={(e) =>
                setForm({ ...form, publishedAt: e.target.value })
              }
            />
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.featured ?? false}
                onChange={(e) =>
                  setForm({ ...form, featured: e.target.checked })
                }
              />
              Featured
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.commentsEnabled ?? true}
                onChange={(e) =>
                  setForm({ ...form, commentsEnabled: e.target.checked })
                }
              />
              Enable comments
            </label>
          </div>
        </div>
      </AdminFormDialog>
    </div>
  );
}
