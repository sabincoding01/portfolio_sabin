import { NextResponse } from "next/server";
import { getVisitorFingerprint, likePost } from "@/lib/blog-engagement";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/sanitize";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const limit = rateLimit(`blog-like:${ip}`, 30, 60_000);
  if (!limit.success) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const slug = sanitizeText(body.slug ?? "", 120);
    if (!slug) {
      return NextResponse.json({ error: "Slug required" }, { status: 400 });
    }

    const fingerprint = getVisitorFingerprint(request);
    const result = await likePost(slug, fingerprint);

    if (result.alreadyLiked) {
      return NextResponse.json(
        { likes: result.likes, alreadyLiked: true },
        { status: 409 },
      );
    }

    return NextResponse.json({ likes: result.likes, alreadyLiked: false });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to like post";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
