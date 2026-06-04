import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BlogPostEngagement } from "@/components/blog/blog-post-engagement";
import { getBlogPostBySlug, getBlogPosts } from "@/lib/data";
import { createMetadata } from "@/lib/seo";
import { formatDate, readingTime } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return {};
  return createMetadata({
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    path: `/blog/${slug}`,
    image: post.coverImage,
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:py-16 lg:px-8">
      <Button variant="ghost" asChild className="mb-6">
        <Link href="/blog">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to blog
        </Link>
      </Button>

      {post.coverImage && (
        <div className="relative mb-8 aspect-video overflow-hidden rounded-2xl">
          <Image
            src={post.coverImage}
            alt=""
            fill
            className="object-cover"
            priority
            sizes="800px"
          />
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {post.categories.map((c) => (
          <Badge key={c} variant="secondary">
            {c}
          </Badge>
        ))}
        {post.tags.map((t) => (
          <Badge key={t} variant="outline">
            #{t}
          </Badge>
        ))}
      </div>

      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        {post.title}
      </h1>
      <p className="mt-4 text-muted-foreground">
        {post.author ?? "Sabin Timalsina"} · {formatDate(post.publishedAt)} ·{" "}
        {readingTime(post.content)} min read
      </p>

      <div className="prose prose-lg dark:prose-invert mt-8 max-w-none prose-headings:tracking-tight prose-p:leading-relaxed prose-img:rounded-xl">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content}</ReactMarkdown>
      </div>

      <BlogPostEngagement
        key={post.slug}
        slug={post.slug}
        initialLikes={post.likes ?? 0}
        commentsEnabled={post.commentsEnabled !== false}
        shareTitle={post.title}
      />
    </article>
  );
}
