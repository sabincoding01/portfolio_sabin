"use client";

import Image from "next/image";
import Link from "next/link";
import { Calendar, Clock, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { BlogPost } from "@/types";
import { formatDate, readingTime } from "@/lib/utils";

export function BlogCard({
  post,
  featured = false,
}: {
  post: BlogPost;
  featured?: boolean;
}) {
  const mins = readingTime(post.content);

  return (
    <Card
      data-blog-card
      data-title={post.title}
      className="group glass overflow-hidden transition-all hover:-translate-y-1 hover:shadow-lg"
    >
      {post.coverImage && (
        <div
          className={`relative overflow-hidden bg-muted/30 ${
            featured ? "aspect-[21/9]" : "aspect-video"
          }`}
        >
          <Image
            src={post.coverImage}
            alt=""
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes={featured ? "800px" : "400px"}
          />
        </div>
      )}
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {post.categories.slice(0, 3).map((c) => (
            <Badge key={c} variant="secondary" className="text-xs">
              {c}
            </Badge>
          ))}
          {post.featured && (
            <Badge className="text-xs">Featured</Badge>
          )}
        </div>
        <CardTitle className={featured ? "text-2xl leading-snug" : "text-lg leading-snug"}>
          <Link href={`/blog/${post.slug}`} className="hover:text-primary">
            {post.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
          {post.excerpt}
        </p>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" aria-hidden />
          {formatDate(post.publishedAt)}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          {mins} min read
        </span>
        {(post.likes ?? 0) > 0 && (
          <span className="inline-flex items-center gap-1">
            <Heart className="h-3.5 w-3.5" aria-hidden />
            {post.likes}
          </span>
        )}
      </CardFooter>
    </Card>
  );
}
