"use client";

import { useCallback, useEffect, useState } from "react";
import { Heart, Link2, Loader2, MessageCircle } from "lucide-react";
import {
  FacebookIcon,
  LinkedInIcon,
  TwitterIcon,
} from "@/components/icons/social-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SITE } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

const LIKED_KEY = "portfolio-liked-posts";

function getLikedSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LIKED_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function markLiked(slug: string) {
  const slugs = getLikedSlugs();
  if (!slugs.includes(slug)) {
    localStorage.setItem(LIKED_KEY, JSON.stringify([...slugs, slug]));
  }
}

type Comment = {
  id: string;
  name: string;
  message: string;
  createdAt: string;
};

export function BlogPostEngagement({
  slug,
  initialLikes = 0,
  commentsEnabled = true,
  shareTitle,
}: {
  slug: string;
  initialLikes?: number;
  commentsEnabled?: boolean;
  shareTitle: string;
}) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(() => getLikedSlugs().includes(slug));
  const [likeLoading, setLikeLoading] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(commentsEnabled);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/blog/${slug}`
      : `${SITE.url}/blog/${slug}`;

  const loadComments = useCallback(async () => {
    if (!commentsEnabled) return;
    try {
      const res = await fetch(`/api/blog/comments?slug=${encodeURIComponent(slug)}`);
      const data = await res.json();
      if (res.ok) setComments(data.comments ?? []);
    } finally {
      setCommentsLoading(false);
    }
  }, [slug, commentsEnabled]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const handleLike = async () => {
    if (liked || likeLoading) return;
    setLikeLoading(true);
    try {
      const res = await fetch("/api/blog/like", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const data = await res.json();
      if (res.status === 409 || data.alreadyLiked) {
        setLiked(true);
        markLiked(slug);
        if (data.likes != null) setLikes(data.likes);
        toast.info("You already liked this post");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Failed to like");
      setLikes(data.likes);
      setLiked(true);
      markLiked(slug);
      toast.success("Thanks for the like!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not like post");
    } finally {
      setLikeLoading(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/blog/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name: name.trim(), message: message.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to post comment");
      setComments((prev) => [data.comment, ...prev]);
      setName("");
      setMessage("");
      toast.success("Comment posted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(shareTitle);

  return (
    <div className="mt-12 space-y-10 border-t border-border pt-10">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant={liked ? "secondary" : "outline"}
          size="sm"
          onClick={() => void handleLike()}
          disabled={liked || likeLoading}
          aria-pressed={liked}
          aria-label={liked ? "Already liked" : "Like this post"}
        >
          {likeLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Heart
              className={`mr-2 h-4 w-4 ${liked ? "fill-primary text-primary" : ""}`}
            />
          )}
          {likes} {likes === 1 ? "like" : "likes"}
        </Button>

        <span className="text-sm text-muted-foreground">Share:</span>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="icon" asChild aria-label="Share on Twitter">
            <a
              href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <TwitterIcon className="h-4 w-4" />
            </a>
          </Button>
          <Button variant="ghost" size="icon" asChild aria-label="Share on LinkedIn">
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <LinkedInIcon className="h-4 w-4" />
            </a>
          </Button>
          <Button variant="ghost" size="icon" asChild aria-label="Share on Facebook">
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FacebookIcon className="h-4 w-4" />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void copyLink()}
            aria-label="Copy link"
          >
            <Link2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {commentsEnabled && (
        <section aria-labelledby="comments-heading">
          <h2
            id="comments-heading"
            className="mb-4 flex items-center gap-2 text-lg font-semibold"
          >
            <MessageCircle className="h-5 w-5" />
            Comments ({comments.length})
          </h2>

          <form onSubmit={submitComment} className="mb-8 space-y-3 rounded-xl border border-border bg-muted/20 p-4">
            <div>
              <Label htmlFor="comment-name">Name</Label>
              <Input
                id="comment-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={80}
                autoComplete="name"
              />
            </div>
            <div>
              <Label htmlFor="comment-message">Message</Label>
              <Textarea
                id="comment-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={3}
                maxLength={1000}
              />
            </div>
            <Button type="submit" variant="gradient" disabled={submitting}>
              {submitting ? "Posting…" : "Post comment"}
            </Button>
          </form>

          {commentsLoading ? (
            <p className="text-sm text-muted-foreground">Loading comments…</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No comments yet. Be the first to share your thoughts.
            </p>
          ) : (
            <ul className="space-y-4">
              {comments.map((c) => (
                <li
                  key={c.id}
                  className="rounded-lg border border-border bg-card/50 p-4"
                >
                  <p className="font-medium">{c.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDate(c.createdAt)}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed">{c.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
