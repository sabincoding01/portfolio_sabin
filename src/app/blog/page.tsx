import { PageHeader } from "@/components/layout/page-header";
import { BlogList } from "@/components/blog/blog-list";
import { getBlogPosts } from "@/lib/data";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Blog",
  description: "Articles on React, web development, and teaching.",
  path: "/blog",
});

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16 lg:px-8">
      <PageHeader
        title="Blog"
        description="Insights on development, design, and teaching."
      />
      <BlogList posts={posts} />
    </div>
  );
}
